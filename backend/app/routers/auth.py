"""Authentication and profile endpoints."""

from __future__ import annotations

import json
import secrets
import sqlite3
from datetime import datetime, timezone
from typing import Any
from uuid import uuid4

from fastapi import APIRouter, Body, Depends, HTTPException, status

from ..auth import (
    create_access_token,
    get_current_user,
    hash_password,
    verify_password,
)
from ..database import get_db
from ..gamification import BADGE_CATALOG, compute_level_progress
from ..guests import GUEST_EMAIL_DOMAIN, is_guest_email
from ..rate_limit import rate_limit
from ..schemas import (
    DeleteAccountRequest,
    LoginRequest,
    ProfileUpdateRequest,
    RegisterRequest,
    UpgradeGuestRequest,
)
from ..seed import STARTER_QUESTIONS

router = APIRouter(prefix="/api/auth", tags=["auth"])


def serialize_user(conn: sqlite3.Connection, user: dict[str, Any]) -> dict[str, Any]:
    """Return safe user profile enriched with XP progress, badges, and vault counts."""
    progress = compute_level_progress(int(user["xp"]))
    unlocked_rows = conn.execute(
        "SELECT badge_code, unlocked_at FROM user_badges WHERE user_id = ? ORDER BY unlocked_at",
        (user["id"],),
    ).fetchall()
    unlocked_map = {r["badge_code"]: r["unlocked_at"] for r in unlocked_rows}

    badges = [
        {
            **b,
            "unlocked": b["code"] in unlocked_map,
            "unlocked_at": unlocked_map.get(b["code"]),
        }
        for b in BADGE_CATALOG
    ]

    vault_count = conn.execute(
        "SELECT COUNT(*) AS cnt FROM questions WHERE user_id = ?", (user["id"],)
    ).fetchone()["cnt"]
    completed_count = conn.execute(
        "SELECT COALESCE(SUM(total_questions), 0) AS cnt FROM study_sessions WHERE user_id = ?",
        (user["id"],),
    ).fetchone()["cnt"]

    try:
        topics = json.loads(user["preferred_topics"])
    except (TypeError, ValueError):
        topics = ["SOLID Principles", "PHP Basics", "Laravel Advanced"]

    return {
        "id": user["id"],
        "email": user["email"],
        "is_guest": is_guest_email(str(user["email"])),
        "username": user["username"],
        "title": user["title"],
        "avatar_url": user["avatar_url"],
        "xp": progress.total_xp,
        "level": progress.level,
        "current_level_xp": progress.current_level_xp,
        "next_level_xp": progress.next_level_xp,
        "progress_percent": progress.progress_percent,
        "streak_days": user["streak_days"],
        "last_study_date": user["last_study_date"],
        "daily_goal": user["daily_goal"],
        "reminder_time": user["reminder_time"],
        "reminder_enabled": bool(user["reminder_enabled"]),
        "preferred_topics": topics,
        "ai_provider": user["ai_provider"],
        "onboarded": user["onboarded_at"] is not None,
        "badges_unlocked": len(unlocked_map),
        "badges": badges,
        "vault_count": vault_count,
        "completed_count": completed_count,
    }


def _seed_starter_questions(conn: sqlite3.Connection, user_id: int, questions: list[dict[str, Any]], now_iso: str) -> None:
    """Insert starter questions into a newly created user's Knowledge Vault."""
    for q in questions:
        conn.execute(
            """
            INSERT INTO questions (
                user_id, category, topic_tag, question, hint, answer, code_snippet,
                options_json, correct_index, difficulty, source_type,
                next_review_at, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'seed', ?, ?, ?)
            """,
            (
                user_id,
                q["category"],
                q["topic_tag"],
                q["question"],
                q["hint"],
                q["answer"],
                q["code_snippet"],
                json.dumps(q["options"], ensure_ascii=False),
                q["correct_index"],
                q["difficulty"],
                now_iso,
                now_iso,
                now_iso,
            ),
        )


@router.post(
    "/register",
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(rate_limit("auth_register", limit=5, window_seconds=60))],
)
def register(payload: RegisterRequest, db: sqlite3.Connection = Depends(get_db)) -> dict[str, Any]:
    """Create a new learner account with starter questions."""
    email = payload.email.strip().lower()
    if email.endswith(GUEST_EMAIL_DOMAIN):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="Email không hợp lệ",
        )
    existing = db.execute("SELECT id FROM users WHERE email = ?", (email,)).fetchone()
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email đã được đăng ký")

    now_iso = datetime.now(timezone.utc).isoformat()
    try:
        cur = db.execute(
            """
            INSERT INTO users (email, username, title, password_hash, created_at)
            VALUES (?, ?, ?, ?, ?)
            """,
            (email, payload.username.strip(), payload.title.strip(), hash_password(payload.password), now_iso),
        )
    except sqlite3.IntegrityError as exc:  # same email registered between the check above and this INSERT
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email đã được đăng ký") from exc
    user_id = cur.lastrowid

    # Give new users 6 essential starter flashcards so Learn works immediately
    _seed_starter_questions(db, user_id, STARTER_QUESTIONS[:6], now_iso)

    user = dict(db.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone())
    token = create_access_token(user_id, email)
    return {"access_token": token, "token_type": "bearer", "user": serialize_user(db, user)}


@router.post(
    "/upgrade",
    dependencies=[Depends(rate_limit("auth_upgrade", limit=5, window_seconds=60))],
)
def upgrade_guest(
    payload: UpgradeGuestRequest,
    user: dict[str, Any] = Depends(get_current_user),
    db: sqlite3.Connection = Depends(get_db),
) -> dict[str, Any]:
    """Turn the current guest into a registered account in place, keeping every question, log and badge."""
    if not is_guest_email(str(user["email"])):
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Tài khoản này đã được đăng ký")
    email = payload.email.lower()
    if email.endswith(GUEST_EMAIL_DOMAIN):
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_CONTENT, detail="Email không hợp lệ")
    columns = ["email = ?", "username = ?", "password_hash = ?"]
    values: list[Any] = [email, payload.username, hash_password(payload.password)]
    title = (payload.title or "").strip()
    if title:  # blank or omitted: keep the current title (the register form may send an empty one)
        columns.append("title = ?")
        values.append(title)
    try:
        # "AND email = <guest email>": if a parallel request already upgraded this guest, nothing matches.
        cur = db.execute(
            f"UPDATE users SET {', '.join(columns)} WHERE id = ? AND email = ?",
            (*values, user["id"], user["email"]),
        )
    except sqlite3.IntegrityError as exc:  # UNIQUE(email): also covers two upgrades racing for one email
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email đã được đăng ký") from exc
    if cur.rowcount == 0:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Tài khoản này đã được đăng ký")

    refreshed = dict(db.execute("SELECT * FROM users WHERE id = ?", (user["id"],)).fetchone())
    token = create_access_token(refreshed["id"], email)
    return {"access_token": token, "token_type": "bearer", "user": serialize_user(db, refreshed)}


@router.post(
    "/login",
    dependencies=[Depends(rate_limit("auth_login", limit=10, window_seconds=60))],
)
def login(payload: LoginRequest, db: sqlite3.Connection = Depends(get_db)) -> dict[str, Any]:
    """Authenticate an existing learner."""
    email = payload.email.strip().lower()
    row = db.execute("SELECT * FROM users WHERE email = ?", (email,)).fetchone()
    if not row or not verify_password(payload.password, row["password_hash"]):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Email hoặc mật khẩu không đúng")

    user = dict(row)
    token = create_access_token(user["id"], user["email"])
    return {"access_token": token, "token_type": "bearer", "user": serialize_user(db, user)}


@router.post(
    "/guest",
    dependencies=[Depends(rate_limit("auth_guest", limit=10, window_seconds=60))],
)
def guest_demo_login(db: sqlite3.Connection = Depends(get_db)) -> dict[str, Any]:
    """Create an isolated guest account with starter questions."""
    now_iso = datetime.now(timezone.utc).isoformat()
    guest_email = f"guest-{uuid4().hex[:12]}{GUEST_EMAIL_DOMAIN}"
    cur = db.execute(
        """
        INSERT INTO users (email, username, title, password_hash, created_at)
        VALUES (?, ?, ?, ?, ?)
        """,
        (
            guest_email,
            "Khách",
            "Laravel Learner",
            hash_password(secrets.token_urlsafe(24)),
            now_iso,
        ),
    )
    user_id = cur.lastrowid
    _seed_starter_questions(db, user_id, STARTER_QUESTIONS, now_iso)

    user = dict(db.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone())
    token = create_access_token(user["id"], user["email"])
    return {"access_token": token, "token_type": "bearer", "user": serialize_user(db, user)}


@router.get("/me")
def get_me(
    user: dict[str, Any] = Depends(get_current_user),
    db: sqlite3.Connection = Depends(get_db),
) -> dict[str, Any]:
    """Return current authenticated user's profile."""
    return serialize_user(db, user)


@router.patch("/me")
def update_me(
    payload: ProfileUpdateRequest,
    user: dict[str, Any] = Depends(get_current_user),
    db: sqlite3.Connection = Depends(get_db),
) -> dict[str, Any]:
    """Update profile info, daily goal, study schedule reminder, or AI provider preference."""
    updates: list[str] = []
    values: list[Any] = []

    if payload.username is not None:
        updates.append("username = ?")
        values.append(payload.username.strip())
    if payload.title is not None:
        updates.append("title = ?")
        values.append(payload.title.strip())
    if payload.avatar_url is not None:
        updates.append("avatar_url = ?")
        values.append(payload.avatar_url.strip())
    if payload.daily_goal is not None:
        updates.append("daily_goal = ?")
        values.append(payload.daily_goal)
    if payload.reminder_time is not None:
        updates.append("reminder_time = ?")
        values.append(payload.reminder_time)
    if payload.reminder_enabled is not None:
        updates.append("reminder_enabled = ?")
        values.append(1 if payload.reminder_enabled else 0)
    if payload.preferred_topics is not None:
        updates.append("preferred_topics = ?")
        values.append(json.dumps(payload.preferred_topics, ensure_ascii=False))
    if payload.ai_provider is not None:
        updates.append("ai_provider = ?")
        values.append(payload.ai_provider)
    if payload.onboarded:
        updates.append("onboarded_at = COALESCE(onboarded_at, ?)")
        values.append(datetime.now(timezone.utc).isoformat())

    if updates:
        values.append(user["id"])
        db.execute(f"UPDATE users SET {', '.join(updates)} WHERE id = ?", values)

    refreshed = dict(db.execute("SELECT * FROM users WHERE id = ?", (user["id"],)).fetchone())
    return serialize_user(db, refreshed)


@router.delete("/me")
def delete_me(
    payload: DeleteAccountRequest = Body(default_factory=DeleteAccountRequest),
    user: dict[str, Any] = Depends(get_current_user),
    db: sqlite3.Connection = Depends(get_db),
) -> dict[str, bool]:
    """Delete current user and all associated data from SQLite."""
    is_guest = is_guest_email(str(user["email"]))
    if not is_guest:
        if not payload.password:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                detail="Vui lòng nhập mật khẩu để xác nhận xoá tài khoản",
            )
        if not verify_password(payload.password, user["password_hash"]):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Mật khẩu không đúng",
            )

    user_id = user["id"]
    db.execute("DELETE FROM study_logs WHERE user_id = ?", (user_id,))
    db.execute("DELETE FROM study_sessions WHERE user_id = ?", (user_id,))
    db.execute("DELETE FROM user_badges WHERE user_id = ?", (user_id,))
    db.execute("DELETE FROM analysis_history WHERE user_id = ?", (user_id,))
    db.execute("DELETE FROM questions WHERE user_id = ?", (user_id,))
    db.execute("DELETE FROM users WHERE id = ?", (user_id,))
    return {"deleted": True}
