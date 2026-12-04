"""Authentication and profile endpoints."""

from __future__ import annotations

import json
import sqlite3
from datetime import datetime, timezone
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, status

from ..auth import (
    DEMO_USER_EMAIL,
    create_access_token,
    get_current_user,
    hash_password,
    verify_password,
)
from ..database import get_db
from ..gamification import BADGE_CATALOG, compute_level_progress
from ..schemas import LoginRequest, ProfileUpdateRequest, RegisterRequest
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
        "badges_unlocked": len(unlocked_map),
        "badges": badges,
        "vault_count": vault_count,
        "completed_count": completed_count,
    }


@router.post("/register", status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, db: sqlite3.Connection = Depends(get_db)) -> dict[str, Any]:
    """Create a new learner account with starter questions."""
    email = payload.email.strip().lower()
    existing = db.execute("SELECT id FROM users WHERE email = ?", (email,)).fetchone()
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email đã được đăng ký")

    now_iso = datetime.now(timezone.utc).isoformat()
    cur = db.execute(
        """
        INSERT INTO users (email, username, title, password_hash, created_at)
        VALUES (?, ?, ?, ?, ?)
        """,
        (email, payload.username.strip(), payload.title.strip(), hash_password(payload.password), now_iso),
    )
    user_id = cur.lastrowid

    # Give new users 6 essential starter flashcards so Learn works immediately
    for q in STARTER_QUESTIONS[:6]:
        db.execute(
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

    user = dict(db.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone())
    token = create_access_token(user_id, email)
    return {"access_token": token, "token_type": "bearer", "user": serialize_user(db, user)}


@router.post("/login")
def login(payload: LoginRequest, db: sqlite3.Connection = Depends(get_db)) -> dict[str, Any]:
    """Authenticate an existing learner."""
    email = payload.email.strip().lower()
    row = db.execute("SELECT * FROM users WHERE email = ?", (email,)).fetchone()
    if not row or not verify_password(payload.password, row["password_hash"]):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Email hoặc mật khẩu không đúng")

    user = dict(row)
    token = create_access_token(user["id"], user["email"])
    return {"access_token": token, "token_type": "bearer", "user": serialize_user(db, user)}


@router.post("/guest")
def guest_demo_login(db: sqlite3.Connection = Depends(get_db)) -> dict[str, Any]:
    """Instant demo login for the seeded Laravel Architect profile."""
    row = db.execute("SELECT * FROM users WHERE email = ?", (DEMO_USER_EMAIL,)).fetchone()
    if not row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Demo account unavailable")
    user = dict(row)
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

    if updates:
        values.append(user["id"])
        db.execute(f"UPDATE users SET {', '.join(updates)} WHERE id = ?", values)

    refreshed = dict(db.execute("SELECT * FROM users WHERE id = ?", (user["id"],)).fetchone())
    return serialize_user(db, refreshed)
