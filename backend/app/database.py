"""SQLite database initialization and connection helpers."""

from __future__ import annotations

import sqlite3
from contextlib import contextmanager
from pathlib import Path
from typing import Iterator

from . import config


SCHEMA_SQL = """
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE NOT NULL,
    username TEXT NOT NULL,
    title TEXT NOT NULL DEFAULT 'Laravel Architect',
    password_hash TEXT NOT NULL,
    avatar_url TEXT NOT NULL DEFAULT '',
    xp INTEGER NOT NULL DEFAULT 0,
    level INTEGER NOT NULL DEFAULT 1,
    streak_days INTEGER NOT NULL DEFAULT 0,
    last_study_date TEXT,
    daily_goal INTEGER NOT NULL DEFAULT 10,
    reminder_time TEXT NOT NULL DEFAULT '20:00',
    reminder_enabled INTEGER NOT NULL DEFAULT 1,
    preferred_topics TEXT NOT NULL DEFAULT '["SOLID Principles","PHP Basics","Laravel Advanced"]',
    ai_provider TEXT NOT NULL DEFAULT 'builtin',
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS questions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    category TEXT NOT NULL,
    topic_tag TEXT NOT NULL DEFAULT 'PHP/Laravel',
    question TEXT NOT NULL,
    hint TEXT NOT NULL DEFAULT '',
    answer TEXT NOT NULL,
    code_snippet TEXT NOT NULL DEFAULT '',
    options_json TEXT NOT NULL DEFAULT '[]',
    correct_index INTEGER NOT NULL DEFAULT 0,
    difficulty TEXT NOT NULL DEFAULT 'intermediate',
    source_type TEXT NOT NULL DEFAULT 'manual',
    source_excerpt TEXT NOT NULL DEFAULT '',
    is_mastered INTEGER NOT NULL DEFAULT 0,
    times_reviewed INTEGER NOT NULL DEFAULT 0,
    times_correct INTEGER NOT NULL DEFAULT 0,
    repetitions INTEGER NOT NULL DEFAULT 0,
    interval_days INTEGER NOT NULL DEFAULT 0,
    ease_factor REAL NOT NULL DEFAULT 2.5,
    next_review_at TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_questions_user_category ON questions(user_id, category);
CREATE INDEX IF NOT EXISTS idx_questions_due ON questions(user_id, next_review_at);

CREATE TABLE IF NOT EXISTS study_sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    mode TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'All',
    total_questions INTEGER NOT NULL DEFAULT 0,
    correct_count INTEGER NOT NULL DEFAULT 0,
    xp_earned INTEGER NOT NULL DEFAULT 0,
    duration_seconds INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS study_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    session_id INTEGER REFERENCES study_sessions(id) ON DELETE SET NULL,
    question_id INTEGER NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
    quality INTEGER NOT NULL,
    is_correct INTEGER NOT NULL,
    xp_earned INTEGER NOT NULL DEFAULT 0,
    reviewed_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_study_logs_user_date ON study_logs(user_id, reviewed_at);
CREATE INDEX IF NOT EXISTS idx_study_logs_question ON study_logs(question_id);
CREATE INDEX IF NOT EXISTS idx_study_logs_session ON study_logs(session_id);
CREATE INDEX IF NOT EXISTS idx_study_sessions_user ON study_sessions(user_id);

CREATE TABLE IF NOT EXISTS user_badges (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    badge_code TEXT NOT NULL,
    unlocked_at TEXT NOT NULL,
    UNIQUE(user_id, badge_code)
);

CREATE TABLE IF NOT EXISTS analysis_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    raw_input TEXT NOT NULL,
    detected_topics_json TEXT NOT NULL,
    generated_count INTEGER NOT NULL,
    accuracy_score REAL NOT NULL,
    provider_used TEXT NOT NULL,
    created_at TEXT NOT NULL
);

-- Every foreign-key child column is indexed: ON DELETE CASCADE would otherwise scan the whole table per row.
CREATE INDEX IF NOT EXISTS idx_analysis_history_user ON analysis_history(user_id);
"""


def get_connection(db_path: Path | None = None) -> sqlite3.Connection:
    """Open a configured SQLite connection."""
    target = db_path or config.DB_PATH
    target.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(target), check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


def init_db(db_path: Path | None = None) -> None:
    """Create tables and indexes if they do not exist."""
    conn = get_connection(db_path)
    try:
        conn.executescript(SCHEMA_SQL)
        conn.commit()
    finally:
        conn.close()


@contextmanager
def db_session(db_path: Path | None = None) -> Iterator[sqlite3.Connection]:
    """Context-managed database session that commits or rolls back automatically."""
    conn = get_connection(db_path)
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def get_db() -> Iterator[sqlite3.Connection]:
    """FastAPI dependency yielding a SQLite connection."""
    with db_session() as conn:
        yield conn
