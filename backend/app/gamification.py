"""Gamification engine (XP, levels, streaks, badges) and SM-2 spaced repetition."""

from __future__ import annotations

import sqlite3
from dataclasses import dataclass
from datetime import date, datetime, timedelta, timezone
from typing import Any


XP_PER_LEVEL_STEP = 250  # Level N requires N * 250 XP to advance; Level 12 max = 3,000 XP

BADGE_CATALOG: list[dict[str, str]] = [
    {
        "code": "first_step",
        "name": "First Step",
        "description": "Hoàn thành câu hỏi ôn tập đầu tiên",
        "icon": "school",
    },
    {
        "code": "solid_craftsman",
        "name": "SOLID Craftsman",
        "description": "Trả lời đúng 5 câu thuộc chủ đề SOLID Principles",
        "icon": "architecture",
    },
    {
        "code": "php_artisan",
        "name": "PHP Artisan",
        "description": "Thành thạo ít nhất 3 câu hỏi PHP hoặc Laravel",
        "icon": "code",
    },
    {
        "code": "ai_curator",
        "name": "AI Curator",
        "description": "Phân tích và lưu câu hỏi từ Data Analyzer vào kho",
        "icon": "auto_awesome",
    },
    {
        "code": "streak_5",
        "name": "5-Day Streak",
        "description": "Duy trì chuỗi học tập liên tục 5 ngày",
        "icon": "local_fire_department",
    },
    {
        "code": "vault_keeper",
        "name": "Vault Keeper",
        "description": "Sở hữu từ 15 câu hỏi trở lên trong Knowledge Vault",
        "icon": "inventory_2",
    },
]


@dataclass(frozen=True)
class LevelProgress:
    level: int
    total_xp: int
    current_level_xp: int
    next_level_xp: int
    progress_percent: int


def compute_level_progress(total_xp: int) -> LevelProgress:
    """Compute current level and XP within the current level bracket.

    Uses a clean linear bracket size (level * 250 XP), so Level 12 has a
    3,000 XP cap matching the Learning Lab profile prototype.
    """
    remaining = max(0, total_xp)
    level = 1
    while remaining >= level * XP_PER_LEVEL_STEP:
        remaining -= level * XP_PER_LEVEL_STEP
        level += 1
    cap = level * XP_PER_LEVEL_STEP
    pct = min(100, round((remaining / cap) * 100)) if cap else 0
    return LevelProgress(
        level=level,
        total_xp=total_xp,
        current_level_xp=remaining,
        next_level_xp=cap,
        progress_percent=pct,
    )


def apply_sm2(
    repetitions: int,
    interval_days: int,
    ease_factor: float,
    quality: int,
    now: datetime | None = None,
) -> tuple[int, int, float, str, bool]:
    """Run SM-2 spaced repetition update for quality in 1..5.

    Returns (new_repetitions, new_interval_days, new_ease_factor, next_review_iso, is_mastered).
    """
    current_time = now or datetime.now(timezone.utc)
    q = max(1, min(5, quality))

    if q < 3:
        new_reps = 0
        new_interval = 1
    else:
        if repetitions == 0:
            new_interval = 1
        elif repetitions == 1:
            new_interval = 6
        else:
            new_interval = max(1, round(interval_days * ease_factor))
        new_reps = repetitions + 1

    new_ef = ease_factor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))
    new_ef = round(max(1.3, new_ef), 2)

    # Hard (3) schedules sooner than Easy (5) on first pass
    if q == 3 and new_reps == 1:
        next_review = current_time + timedelta(hours=12)
    elif q == 1:
        next_review = current_time + timedelta(minutes=10)
    else:
        next_review = current_time + timedelta(days=new_interval)

    is_mastered = new_reps >= 2 and new_interval >= 6
    return new_reps, new_interval, new_ef, next_review.isoformat(), is_mastered


def update_streak(last_study_date: str | None, current_streak: int, today: date | None = None) -> tuple[int, str]:
    """Update daily study streak using YYYY-MM-DD dates."""
    today_date = today or datetime.now(timezone.utc).date()
    today_str = today_date.isoformat()

    if last_study_date == today_str:
        return max(1, current_streak), today_str

    if last_study_date:
        try:
            prev = date.fromisoformat(last_study_date)
            if (today_date - prev).days == 1:
                return current_streak + 1, today_str
        except ValueError:
            pass

    return 1, today_str


def evaluate_and_unlock_badges(conn: sqlite3.Connection, user_id: int) -> list[dict[str, Any]]:
    """Unlock any newly earned badges for user_id and return them."""
    now_iso = datetime.now(timezone.utc).isoformat()
    user = conn.execute("SELECT streak_days FROM users WHERE id = ?", (user_id,)).fetchone()
    if not user:
        return []

    total_logs = conn.execute(
        "SELECT COUNT(*) AS cnt FROM study_logs WHERE user_id = ?", (user_id,)
    ).fetchone()["cnt"]

    solid_correct = conn.execute(
        """
        SELECT COUNT(*) AS cnt
        FROM study_logs sl
        JOIN questions q ON q.id = sl.question_id
        WHERE sl.user_id = ? AND sl.is_correct = 1 AND q.category LIKE '%SOLID%'
        """,
        (user_id,),
    ).fetchone()["cnt"]

    php_mastered = conn.execute(
        """
        SELECT COUNT(*) AS cnt FROM questions
        WHERE user_id = ? AND is_mastered = 1
          AND (category LIKE '%PHP%' OR category LIKE '%Laravel%')
        """,
        (user_id,),
    ).fetchone()["cnt"]

    analyzer_saved = conn.execute(
        "SELECT COUNT(*) AS cnt FROM questions WHERE user_id = ? AND source_type = 'analyzer'",
        (user_id,),
    ).fetchone()["cnt"]

    vault_total = conn.execute(
        "SELECT COUNT(*) AS cnt FROM questions WHERE user_id = ?", (user_id,)
    ).fetchone()["cnt"]

    criteria = {
        "first_step": total_logs >= 1,
        "solid_craftsman": solid_correct >= 5,
        "php_artisan": php_mastered >= 3,
        "ai_curator": analyzer_saved >= 1,
        "streak_5": user["streak_days"] >= 5,
        "vault_keeper": vault_total >= 15,
    }

    existing = {
        row["badge_code"]
        for row in conn.execute("SELECT badge_code FROM user_badges WHERE user_id = ?", (user_id,)).fetchall()
    }

    newly_unlocked: list[dict[str, Any]] = []
    catalog_map = {b["code"]: b for b in BADGE_CATALOG}
    for code, met in criteria.items():
        if met and code not in existing:
            conn.execute(
                "INSERT OR IGNORE INTO user_badges (user_id, badge_code, unlocked_at) VALUES (?, ?, ?)",
                (user_id, code, now_iso),
            )
            badge = dict(catalog_map[code])
            badge["unlocked_at"] = now_iso
            newly_unlocked.append(badge)

    return newly_unlocked
