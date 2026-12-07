"""SQLite database initialization and connection helpers."""

from __future__ import annotations

import json
import sqlite3
from contextlib import contextmanager
from pathlib import Path
from typing import Any, Iterator

from . import config
from .packs import PACKS, starter_questions

# The 15 starter cards as the app seeded them before P11, when the answer was always option A.
LEGACY_STARTERS_PATH = Path(__file__).with_name("legacy_starters.json")
# Content columns of a card; a starter card the learner never edited still equals the old card in all of them.
_CARD_COLUMNS = ("category", "topic_tag", "hint", "answer", "code_snippet", "correct_index", "difficulty")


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
    created_at TEXT NOT NULL,
    onboarded_at TEXT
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


def _user_columns(conn: sqlite3.Connection) -> set[str]:
    return {row["name"] for row in conn.execute("PRAGMA table_info(users)")}


def _migrate(conn: sqlite3.Connection) -> None:
    """Bring a database created by an older version up to date. Each step takes the write lock only when it has work."""
    _add_onboarded_at(conn)
    _refresh_legacy_starters(conn)


def _add_onboarded_at(conn: sqlite3.Connection) -> None:
    if "onboarded_at" in _user_columns(conn):
        return  # already current: the usual restart takes no write lock
    # Check again under the write lock, so two app processes starting at once cannot both add the column.
    conn.execute("BEGIN IMMEDIATE")
    if "onboarded_at" not in _user_columns(conn):
        conn.execute("ALTER TABLE users ADD COLUMN onboarded_at TEXT")
        # Accounts from before the first-run guide (P12) already know their way around: never show it to them.
        conn.execute("UPDATE users SET onboarded_at = created_at")
    conn.commit()


def _options(options_json: str) -> Any:
    try:
        return json.loads(options_json)
    except ValueError:
        return None


def _stale_starters(conn: sqlite3.Connection) -> list[tuple[int, dict[str, Any]]]:
    """Seed cards still exactly as seeded before P11, with the current version of each: (row id, card)."""
    legacy = {card["question"]: card for card in json.loads(LEGACY_STARTERS_PATH.read_text(encoding="utf-8"))["cards"]}
    current = {card["question"]: card for card in starter_questions(PACKS)}
    rows = conn.execute(
        f"SELECT id, question, options_json, {', '.join(_CARD_COLUMNS)} FROM questions "
        f"WHERE source_type = 'seed' AND question IN ({', '.join('?' for _ in legacy)})",
        list(legacy),
    ).fetchall()
    stale = []
    for row in rows:
        old, new = legacy[row["question"]], current.get(row["question"])
        untouched = all(row[c] == old[c] for c in _CARD_COLUMNS) and _options(row["options_json"]) == old["options"]
        if new is not None and untouched:
            stale.append((row["id"], new))
    return stale


def _refresh_legacy_starters(conn: sqlite3.Connection) -> None:
    """
    Give the starter cards of accounts from before P11 the current pack version (shuffled options, better hints),
    but only cards the learner never edited. The learning schedule (SM-2 columns, counters) stays as it is.
    """
    if not _stale_starters(conn):
        return  # nothing left to update: the usual restart takes no write lock
    conn.execute("BEGIN IMMEDIATE")
    try:
        # Read again under the lock: a learner may have edited a card since, or another process updated them.
        # Exactly the columns that were matched are written, so no edit of the learner can be overwritten.
        assignments = ", ".join(f"{column} = ?" for column in (*_CARD_COLUMNS, "options_json"))
        for row_id, card in _stale_starters(conn):
            conn.execute(
                f"UPDATE questions SET {assignments} WHERE id = ?",
                (*(card[c] for c in _CARD_COLUMNS), json.dumps(card["options"], ensure_ascii=False), row_id),
            )
        conn.commit()
    except BaseException:
        conn.rollback()
        raise


def init_db(db_path: Path | None = None) -> None:
    """Create tables and indexes if they do not exist, then migrate older databases."""
    conn = get_connection(db_path)
    try:
        conn.executescript(SCHEMA_SQL)
        conn.commit()
        _migrate(conn)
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
