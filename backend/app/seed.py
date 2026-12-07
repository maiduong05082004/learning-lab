"""Database seeding for the default demo architect profile and starter Knowledge Vault."""

from __future__ import annotations

import json
import sqlite3
from datetime import datetime, timedelta, timezone

from . import config
from .auth import DEMO_USER_EMAIL, hash_password
from .gamification import compute_level_progress
from .packs import PACKS, starter_questions


# Starter cards live in the question packs (``starter_order``), so the two never drift apart.
STARTER_QUESTIONS = starter_questions(PACKS)


def seed_demo_data(conn: sqlite3.Connection) -> None:
    """Ensure the demo user and starter Knowledge Vault exist outside production."""
    if config.ENV == "production":
        return

    existing = conn.execute("SELECT id FROM users WHERE email = ?", (DEMO_USER_EMAIL,)).fetchone()
    if existing:
        return

    now = datetime.now(timezone.utc)
    now_iso = now.isoformat()
    today_str = now.date().isoformat()

    # 18,950 XP corresponds to Level 12 with 2,450 / 3,000 XP (82%)
    demo_xp = 18_950
    progress = compute_level_progress(demo_xp)

    cur = conn.execute(
        """
        INSERT INTO users (
            email, username, title, password_hash, avatar_url,
            xp, level, streak_days, last_study_date,
            daily_goal, reminder_time, reminder_enabled,
            preferred_topics, ai_provider, created_at, onboarded_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            DEMO_USER_EMAIL,
            "Mai Dương",
            "Laravel Architect",
            hash_password("learninglab123"),
            "",
            demo_xp,
            progress.level,
            5,
            today_str,
            10,
            "20:00",
            1,
            json.dumps(["SOLID Principles", "PHP Basics", "Laravel Advanced"]),
            "builtin",
            now_iso,
            now_iso,
        ),
    )
    user_id = cur.lastrowid

    for idx, q in enumerate(STARTER_QUESTIONS):
        # Mix mastered cards, upcoming reviews, and cards due immediately so Learn & Schedule feel alive
        if idx < 4:
            is_mastered = 1
            reps = 3
            interval = 12
            next_review = (now + timedelta(days=3 + idx)).isoformat()
            reviewed = 4
            correct = 4
        elif idx < 7:
            is_mastered = 0
            reps = 1
            interval = 1
            next_review = (now + timedelta(days=1)).isoformat()
            reviewed = 2
            correct = 2
        else:
            # Due right now for instant study
            is_mastered = 0
            reps = 0
            interval = 0
            next_review = (now - timedelta(minutes=30)).isoformat()
            reviewed = 0
            correct = 0

        conn.execute(
            """
            INSERT INTO questions (
                user_id, category, topic_tag, question, hint, answer, code_snippet,
                options_json, correct_index, difficulty, source_type, source_excerpt,
                is_mastered, times_reviewed, times_correct,
                repetitions, interval_days, ease_factor, next_review_at,
                created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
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
                "seed",
                "",
                is_mastered,
                reviewed,
                correct,
                reps,
                interval,
                2.5,
                next_review,
                now_iso,
                now_iso,
            ),
        )

    # Seed recent study sessions across the past 5 days for Stats & History
    sessions = [
        ("quiz", "SOLID Principles", 5, 5, 125, 180, 0),
        ("flashcard", "Laravel Advanced", 6, 5, 110, 240, 1),
        ("due_review", "PHP Basics", 4, 4, 95, 150, 2),
        ("quiz", "Database & SQL", 5, 4, 90, 210, 3),
        ("flashcard", "SOLID Principles", 5, 5, 120, 165, 4),
    ]
    first_qid = conn.execute(
        "SELECT id FROM questions WHERE user_id = ? ORDER BY id LIMIT 1", (user_id,)
    ).fetchone()["id"]

    for mode, cat, total, correct, xp, dur, days_ago in sessions:
        dt = (now - timedelta(days=days_ago, hours=2)).isoformat()
        sc = conn.execute(
            """
            INSERT INTO study_sessions (
                user_id, mode, category, total_questions, correct_count, xp_earned, duration_seconds, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (user_id, mode, cat, total, correct, xp, dur, dt),
        )
        sid = sc.lastrowid
        for step in range(total):
            is_ok = 1 if step < correct else 0
            conn.execute(
                """
                INSERT INTO study_logs (
                    user_id, session_id, question_id, quality, is_correct, xp_earned, reviewed_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                (user_id, sid, first_qid, 5 if is_ok else 2, is_ok, 25 if is_ok else 5, dt),
            )

    for code in ("first_step", "solid_craftsman", "streak_5", "vault_keeper"):
        conn.execute(
            "INSERT OR IGNORE INTO user_badges (user_id, badge_code, unlocked_at) VALUES (?, ?, ?)",
            (user_id, code, now_iso),
        )
