"""Study session, SM-2 answer submission, and study history endpoints."""

from __future__ import annotations

import sqlite3
from datetime import datetime, timezone
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Query, status

from ..auth import get_current_user
from ..database import get_db
from ..gamification import (
    apply_sm2,
    compute_level_progress,
    evaluate_and_unlock_badges,
    update_streak,
)
from ..schemas import StudyAnswerRequest, StudySessionCompleteRequest
from .vault import serialize_question

router = APIRouter(prefix="/api/study", tags=["study"])


@router.get("/queue")
def get_study_queue(
    mode: str = Query(default="due"),
    category: str | None = Query(default=None),
    limit: int = Query(default=10, ge=1, le=50),
    topic_prefix: str | None = Query(default=None, min_length=1, max_length=60),
    user: dict[str, Any] = Depends(get_current_user),
    db: sqlite3.Connection = Depends(get_db),
) -> dict[str, Any]:
    """Return questions prioritized for learning (due reviews first, then least reviewed)."""
    now_iso = datetime.now(timezone.utc).isoformat()
    clauses = ["user_id = ?"]
    params: list[Any] = [user["id"]]

    if category and category.lower() != "all":
        clauses.append("category = ?")
        params.append(category)

    if topic_prefix:
        clauses.append("substr(topic_tag, 1, length(?)) = ?")
        params.extend([topic_prefix, topic_prefix])

    if mode == "due":
        clauses.append("next_review_at <= ?")
        params.append(now_iso)

    if mode == "weak":
        clauses.append("times_reviewed > times_correct")
    # Sprint study covers unseen questions first, ordered by increasing difficulty.
    order = "next_review_at ASC, times_reviewed ASC, id ASC"
    if mode == "weak":
        order = "CAST(times_correct AS REAL) / times_reviewed ASC, times_reviewed DESC, id ASC"
    elif mode == "all" and category == "AI Thực chiến" and topic_prefix != "25/12 · ":
        order = "times_reviewed ASC, CASE difficulty WHEN 'beginner' THEN 0 WHEN 'intermediate' THEN 1 ELSE 2 END, id ASC"

    rows = db.execute(
        f"""
        SELECT * FROM questions
        WHERE {' AND '.join(clauses)}
        ORDER BY {order}
        LIMIT ?
        """,
        [*params, limit],
    ).fetchall()

    # If due queue is empty in 'due' mode, fall back to general practice cards so learner isn't blocked
    is_fallback = False
    if not rows and mode == "due":
        fallback_clauses = ["user_id = ?"]
        fallback_params: list[Any] = [user["id"]]
        if category and category.lower() != "all":
            fallback_clauses.append("category = ?")
            fallback_params.append(category)
        if topic_prefix:
            fallback_clauses.append("substr(topic_tag, 1, length(?)) = ?")
            fallback_params.extend([topic_prefix, topic_prefix])
        rows = db.execute(
            f"""
            SELECT * FROM questions
            WHERE {' AND '.join(fallback_clauses)}
            ORDER BY times_reviewed ASC, id ASC
            LIMIT ?
            """,
            [*fallback_params, limit],
        ).fetchall()
        is_fallback = bool(rows)

    due_count = db.execute(
        "SELECT COUNT(*) AS cnt FROM questions WHERE user_id = ? AND next_review_at <= ?",
        (user["id"], now_iso),
    ).fetchone()["cnt"]

    return {
        "items": [serialize_question(r) for r in rows],
        "due_count": due_count,
        "is_fallback_practice": is_fallback,
    }


@router.post("/answer")
def submit_answer(
    payload: StudyAnswerRequest,
    user: dict[str, Any] = Depends(get_current_user),
    db: sqlite3.Connection = Depends(get_db),
) -> dict[str, Any]:
    """Submit a flashcard rating or quiz answer, updating SM-2 schedule, XP, streak, and badges."""
    q_row = db.execute(
        "SELECT * FROM questions WHERE id = ? AND user_id = ?",
        (payload.question_id, user["id"]),
    ).fetchone()
    if not q_row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Không tìm thấy câu hỏi")

    now = datetime.now(timezone.utc)
    now_iso = now.isoformat()

    if payload.selected_option_index is not None:
        is_correct = payload.selected_option_index == q_row["correct_index"]
        quality = 5 if is_correct else 1
    else:
        quality = payload.quality
        is_correct = quality >= 3

    new_reps, new_interval, new_ef, next_review_iso, is_mastered = apply_sm2(
        repetitions=q_row["repetitions"],
        interval_days=q_row["interval_days"],
        ease_factor=float(q_row["ease_factor"]),
        quality=quality,
        now=now,
    )

    xp_gain = {5: 30, 4: 25, 3: 15, 2: 5, 1: 5}.get(quality, 10)
    db.execute(
        """
        UPDATE questions
        SET times_reviewed = times_reviewed + 1,
            times_correct = times_correct + ?,
            repetitions = ?,
            interval_days = ?,
            ease_factor = ?,
            next_review_at = ?,
            is_mastered = ?,
            updated_at = ?
        WHERE id = ? AND user_id = ?
        """,
        (
            1 if is_correct else 0,
            new_reps,
            new_interval,
            new_ef,
            next_review_iso,
            1 if is_mastered else 0,
            now_iso,
            q_row["id"],
            user["id"],
        ),
    )

    new_streak, study_date = update_streak(user["last_study_date"], int(user["streak_days"]), now.date())
    new_total_xp = int(user["xp"]) + xp_gain
    progress = compute_level_progress(new_total_xp)

    db.execute(
        """
        UPDATE users
        SET xp = ?, level = ?, streak_days = ?, last_study_date = ?
        WHERE id = ?
        """,
        (new_total_xp, progress.level, new_streak, study_date, user["id"]),
    )

    db.execute(
        """
        INSERT INTO study_logs (user_id, session_id, question_id, quality, is_correct, xp_earned, reviewed_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
        """,
        (user["id"], payload.session_id, q_row["id"], quality, 1 if is_correct else 0, xp_gain, now_iso),
    )

    unlocked = evaluate_and_unlock_badges(db, user["id"])
    updated_q = db.execute("SELECT * FROM questions WHERE id = ?", (q_row["id"],)).fetchone()

    return {
        "is_correct": is_correct,
        "quality": quality,
        "xp_earned": xp_gain,
        "total_xp": progress.total_xp,
        "level": progress.level,
        "current_level_xp": progress.current_level_xp,
        "next_level_xp": progress.next_level_xp,
        "progress_percent": progress.progress_percent,
        "streak_days": new_streak,
        "next_review_at": next_review_iso,
        "interval_days": new_interval,
        "is_mastered": is_mastered,
        "question": serialize_question(updated_q),
        "unlocked_badges": unlocked,
    }


@router.post("/sessions", status_code=status.HTTP_201_CREATED)
def complete_session(
    payload: StudySessionCompleteRequest,
    user: dict[str, Any] = Depends(get_current_user),
    db: sqlite3.Connection = Depends(get_db),
) -> dict[str, Any]:
    """Record a completed study session in Study History."""
    now_iso = datetime.now(timezone.utc).isoformat()
    cur = db.execute(
        """
        INSERT INTO study_sessions (
            user_id, mode, category, total_questions, correct_count, xp_earned, duration_seconds, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            user["id"],
            payload.mode,
            payload.category,
            payload.total_questions,
            payload.correct_count,
            payload.xp_earned,
            payload.duration_seconds,
            now_iso,
        ),
    )
    row = db.execute("SELECT * FROM study_sessions WHERE id = ?", (cur.lastrowid,)).fetchone()
    return dict(row)


@router.get("/history")
def get_study_history(
    limit: int = Query(default=25, ge=1, le=100),
    user: dict[str, Any] = Depends(get_current_user),
    db: sqlite3.Connection = Depends(get_db),
) -> dict[str, Any]:
    """Return the user's recent study sessions."""
    rows = db.execute(
        "SELECT * FROM study_sessions WHERE user_id = ? ORDER BY id DESC LIMIT ?",
        (user["id"], limit),
    ).fetchall()
    return {"items": [dict(r) for r in rows]}
