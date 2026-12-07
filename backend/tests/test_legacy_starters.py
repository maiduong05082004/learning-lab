"""Starter cards seeded before P11 (answer always option A) get the current pack version, unless the learner edited them."""

from __future__ import annotations

import json
import sqlite3
from pathlib import Path

import pytest

from app import database
from app.database import LEGACY_STARTERS_PATH, _migrate, init_db
from app.packs import PACKS, starter_questions

LEGACY = json.loads(LEGACY_STARTERS_PATH.read_text(encoding="utf-8"))["cards"]
CURRENT = {card["question"]: card for card in starter_questions(PACKS)}
SCHEDULE = "repetitions, interval_days, ease_factor, next_review_at, is_mastered, times_reviewed, times_correct, updated_at"


def insert_card(conn: sqlite3.Connection, user_id: int, card: dict, *, source_type: str = "seed", options_json: str | None = None) -> int:
    """A card as the app stored it, with a learning schedule already under way."""
    cur = conn.execute(
        f"""
        INSERT INTO questions (user_id, category, topic_tag, question, hint, answer, code_snippet, options_json,
            correct_index, difficulty, source_type, {SCHEDULE}, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 3, 12, 2.36, '2026-12-20T08:00:00+00:00', 1, 4, 3,
            '2026-11-02T00:00:00+00:00', '2026-11-01T00:00:00+00:00')
        """,
        (
            user_id, card["category"], card["topic_tag"], card["question"], card["hint"], card["answer"],
            card["code_snippet"], options_json or json.dumps(card["options"], ensure_ascii=False), card["correct_index"],
            card["difficulty"], source_type,
        ),
    )
    return int(cur.lastrowid)


def snapshot(db: Path) -> list[tuple]:
    with sqlite3.connect(db) as conn:
        return conn.execute("SELECT * FROM questions ORDER BY id").fetchall()


def card(db: Path, row_id: int) -> dict:
    with sqlite3.connect(db) as conn:
        conn.row_factory = sqlite3.Row
        return dict(conn.execute("SELECT * FROM questions WHERE id = ?", (row_id,)).fetchone())


def account_from_before_p11(tmp_path: Path) -> tuple[Path, dict[str, int]]:
    """One account with the 15 old starter cards and two cards of the same text that are not old starters."""
    db = tmp_path / "prod.db"
    init_db(db)
    ids: dict[str, int] = {}
    with sqlite3.connect(db) as conn:
        user_id = conn.execute(
            "INSERT INTO users (email, username, password_hash, created_at) VALUES ('old@example.com', 'Cũ', 'x', '2026-11-01')"
        ).lastrowid
        for i, old in enumerate(LEGACY):
            # Card 3 was stored with ASCII escapes: the match compares parsed options, not JSON text.
            ids[f"card{i}"] = insert_card(conn, user_id, old, options_json=json.dumps(old["options"]) if i == 3 else None)
        ids["manual"] = insert_card(conn, user_id, LEGACY[2], source_type="manual")
        ids["installed"] = insert_card(conn, user_id, CURRENT[LEGACY[4]["question"]])
    return db, ids


def assert_current(db: Path, row_id: int) -> None:
    row = card(db, row_id)
    new = CURRENT[row["question"]]
    assert json.loads(row["options_json"]) == new["options"], row["question"]
    for column in database._CARD_COLUMNS:
        assert row[column] == new[column], (column, row["question"])


def test_untouched_old_starters_get_the_current_version_and_keep_their_schedule(tmp_path: Path):
    db, ids = account_from_before_p11(tmp_path)
    before = card(db, ids["card0"])
    init_db(db)  # the restart after deploy runs the migration
    for i in range(len(LEGACY)):
        assert_current(db, ids[f"card{i}"])
    after = card(db, ids["card0"])
    for column in [c.strip() for c in SCHEDULE.split(",")]:
        assert after[column] == before[column], column
    answers = {card(db, ids[f"card{i}"])["correct_index"] for i in range(len(LEGACY))}
    assert answers != {0}, "the point of P11: the answer is no longer always A"


# One learner edit per content column (review P12b S2): the card must stay exactly as the learner left it.
EDITS = {
    "category": "'Ghi chú riêng'",
    "topic_tag": "'Của tôi'",
    "hint": "'Ghi chú của tôi'",
    "answer": "'Câu trả lời tôi tự viết'",
    "code_snippet": "'<?php echo 1;'",
    "correct_index": "(correct_index + 1) % 4",
    "difficulty": "CASE difficulty WHEN 'advanced' THEN 'beginner' ELSE 'advanced' END",
    "options_json": "'[\"A\", \"B\", \"C\", \"D\"]'",
}


def test_every_content_column_is_matched():
    assert set(EDITS) == {*database._CARD_COLUMNS, "options_json"}


@pytest.mark.parametrize("column", sorted(EDITS))
def test_a_card_the_learner_edited_stays_as_it_is(tmp_path: Path, column: str):
    db, ids = account_from_before_p11(tmp_path)
    with sqlite3.connect(db) as conn:
        conn.execute(f"UPDATE questions SET {column} = {EDITS[column]} WHERE id = ?", (ids["card1"],))
    edited = card(db, ids["card1"])
    init_db(db)
    assert card(db, ids["card1"]) == edited
    assert_current(db, ids["card2"])  # the other cards are still updated


def test_cards_the_learner_wrote_or_installed_stay_as_they_are(tmp_path: Path):
    db, ids = account_from_before_p11(tmp_path)
    kept = {name: card(db, ids[name]) for name in ("manual", "installed")}
    init_db(db)
    for name, before in kept.items():
        assert card(db, ids[name]) == before, name


def test_an_edit_made_before_the_lock_is_taken_is_kept(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    """Review P12b N1: the cards are read again under the write lock, so an edit saved just before it survives."""
    db, ids = account_from_before_p11(tmp_path)
    real = database._stale_starters
    calls = []

    def edit_after_first_read(conn):
        found = real(conn)
        if not calls:  # the learner saves an edit between the unlocked read and the write lock
            with sqlite3.connect(db) as other:
                other.execute("UPDATE questions SET hint = 'Vừa sửa' WHERE id = ?", (ids["card5"],))
        calls.append(len(found))
        return found

    monkeypatch.setattr(database, "_stale_starters", edit_after_first_read)
    init_db(db)
    assert card(db, ids["card5"])["hint"] == "Vừa sửa"
    assert calls == [len(LEGACY), len(LEGACY) - 1]


def test_running_again_changes_nothing(tmp_path: Path):
    db, _ = account_from_before_p11(tmp_path)
    init_db(db)
    once = snapshot(db)
    init_db(db)
    assert snapshot(db) == once


def test_a_restart_with_nothing_to_update_takes_no_write_lock(tmp_path: Path):
    db, _ = account_from_before_p11(tmp_path)
    init_db(db)  # migrated
    writer = sqlite3.connect(db)
    writer.execute("BEGIN IMMEDIATE")  # another process is writing
    conn = sqlite3.connect(db, timeout=0.2)
    conn.row_factory = sqlite3.Row
    try:
        _migrate(conn)  # must return at once instead of failing with "database is locked"
    finally:
        conn.close()
        writer.rollback()
        writer.close()


def test_the_legacy_file_lists_the_current_starters_as_they_were_seeded():
    assert sorted(c["question"] for c in LEGACY) == sorted(CURRENT)
    assert {c["correct_index"] for c in LEGACY} == {0}
    assert all(set(c) == {*database._CARD_COLUMNS, "question", "options"} for c in LEGACY)
