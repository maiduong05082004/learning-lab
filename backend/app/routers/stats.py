"""Analytics, topic breakdown, badges, and spaced-repetition study schedule endpoints."""

from __future__ import annotations

import sqlite3
from datetime import datetime, timedelta, timezone
from typing import Any

from fastapi import APIRouter, Depends

from ..auth import get_current_user
from ..database import get_db
from ..gamification import compute_level_progress

router = APIRouter(prefix="/api/stats", tags=["stats"])


@router.get("/overview")
def get_stats_overview(
    user: dict[str, Any] = Depends(get_current_user),
    db: sqlite3.Connection = Depends(get_db),
) -> dict[str, Any]:
    """Return full analytics overview, 7-day chart, topic mastery, and spaced-repetition schedule."""
    now = datetime.now(timezone.utc)
    now_iso = now.isoformat()
    today_date = now.date()

    progress = compute_level_progress(int(user["xp"]))

    totals = db.execute(
        """
        SELECT COUNT(*) AS total_questions,
               COALESCE(SUM(CASE WHEN is_mastered = 1 THEN 1 ELSE 0 END), 0) AS mastered_count,
               COALESCE(SUM(CASE WHEN next_review_at <= ? THEN 1 ELSE 0 END), 0) AS due_now_count
        FROM questions
        WHERE user_id = ?
        """,
        (now_iso, user["id"]),
    ).fetchone()

    review_agg = db.execute(
        """
        SELECT COUNT(*) AS total_reviews,
               COALESCE(SUM(CASE WHEN is_correct = 1 THEN 1 ELSE 0 END), 0) AS correct_reviews
        FROM study_logs
        WHERE user_id = ?
        """,
        (user["id"],),
    ).fetchone()

    total_reviews = review_agg["total_reviews"]
    accuracy_rate = round((review_agg["correct_reviews"] / total_reviews) * 100, 1) if total_reviews else 0.0

    today_prefix = today_date.isoformat()
    today_reviews = db.execute(
        "SELECT COUNT(*) AS cnt FROM study_logs WHERE user_id = ? AND reviewed_at LIKE ?",
        (user["id"], f"{today_prefix}%"),
    ).fetchone()["cnt"]

    # 7-day daily activity series
    weekly_activity: list[dict[str, Any]] = []
    for offset in range(6, -1, -1):
        d = today_date - timedelta(days=offset)
        d_str = d.isoformat()
        row = db.execute(
            """
            SELECT COUNT(*) AS reviews,
                   COALESCE(SUM(xp_earned), 0) AS xp
            FROM study_logs
            WHERE user_id = ? AND reviewed_at LIKE ?
            """,
            (user["id"], f"{d_str}%"),
        ).fetchone()
        weekly_activity.append(
            {
                "date": d_str,
                "label": d.strftime("%a"),
                "reviews": row["reviews"],
                "xp": row["xp"],
            }
        )

    # Breakdown by topic category
    cat_rows = db.execute(
        """
        SELECT category,
               COUNT(*) AS total,
               COALESCE(SUM(CASE WHEN is_mastered = 1 THEN 1 ELSE 0 END), 0) AS mastered,
               COALESCE(SUM(CASE WHEN next_review_at <= ? THEN 1 ELSE 0 END), 0) AS due_now
        FROM questions
        WHERE user_id = ?
        GROUP BY category
        ORDER BY total DESC
        """,
        (now_iso, user["id"]),
    ).fetchall()

    # Upcoming 5-day spaced repetition schedule
    schedule_days: list[dict[str, Any]] = []
    for offset in range(5):
        d = today_date + timedelta(days=offset)
        d_str = d.isoformat()
        if offset == 0:
            due_cnt = totals["due_now_count"]
        else:
            due_cnt = db.execute(
                """
                SELECT COUNT(*) AS cnt FROM questions
                WHERE user_id = ? AND next_review_at LIKE ?
                """,
                (user["id"], f"{d_str}%"),
            ).fetchone()["cnt"]
        schedule_days.append(
            {
                "date": d_str,
                "label": "Hôm nay" if offset == 0 else ("Ngày mai" if offset == 1 else d.strftime("%d/%m")),
                "due_count": due_cnt,
            }
        )

    return {
        "xp": progress.total_xp,
        "level": progress.level,
        "current_level_xp": progress.current_level_xp,
        "next_level_xp": progress.next_level_xp,
        "progress_percent": progress.progress_percent,
        "streak_days": user["streak_days"],
        "daily_goal": user["daily_goal"],
        "today_reviews": today_reviews,
        "reminder_time": user["reminder_time"],
        "reminder_enabled": bool(user["reminder_enabled"]),
        "total_questions": totals["total_questions"],
        "mastered_count": totals["mastered_count"],
        "due_now_count": totals["due_now_count"],
        "total_reviews": total_reviews,
        "accuracy_rate": accuracy_rate,
        "weekly_activity": weekly_activity,
        "topic_breakdown": [dict(r) for r in cat_rows],
        "schedule_days": schedule_days,
    }
