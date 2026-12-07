"""P8: abandoned guest accounts are deleted with all their data; real accounts and active guests are kept."""

from __future__ import annotations

import sqlite3
from datetime import datetime, timedelta, timezone
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

NOW = datetime(2027, 6, 1, 12, 0, tzinfo=timezone.utc)
USER_TABLES = ("questions", "study_sessions", "study_logs", "user_badges", "analysis_history")


def ago(days: float) -> str:
    return (NOW - timedelta(days=days)).isoformat()


@pytest.fixture()
def env(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    db_file = tmp_path / "p8.db"
    monkeypatch.setenv("LEARNING_LAB_DB_PATH", str(db_file))

    from app import config
    from app.main import create_app

    monkeypatch.setattr(config, "DB_PATH", db_file)
    with TestClient(create_app()) as client:
        yield client, db_file


def new_guest(client: TestClient) -> tuple[int, str]:
    res = client.post("/api/auth/guest")
    assert res.status_code == 200
    return res.json()["user"]["id"], res.json()["access_token"]


def age_account(db_file: Path, user_id: int, created_days_ago: float) -> None:
    """Move the account and its starter questions back in time, as if created `created_days_ago` days ago."""
    stamp = ago(created_days_ago)
    with sqlite3.connect(db_file) as conn:
        conn.execute("UPDATE users SET created_at = ? WHERE id = ?", (stamp, user_id))
        conn.execute("UPDATE questions SET created_at = ?, updated_at = ? WHERE user_id = ?", (stamp, stamp, user_id))


def add_study_log(db_file: Path, user_id: int, days_ago: float) -> None:
    with sqlite3.connect(db_file) as conn:
        qid = conn.execute("SELECT id FROM questions WHERE user_id = ? LIMIT 1", (user_id,)).fetchone()[0]
        conn.execute(
            "INSERT INTO study_logs (user_id, question_id, quality, is_correct, reviewed_at) VALUES (?, ?, 4, 1, ?)",
            (user_id, qid, ago(days_ago)),
        )


def purge(db_file: Path, **kwargs) -> int:
    from app.database import db_session
    from app.guests import purge_abandoned_guests

    with db_session(db_file) as conn:
        return purge_abandoned_guests(conn, now=NOW, **kwargs)


def user_ids(db_file: Path) -> set[int]:
    with sqlite3.connect(db_file) as conn:
        return {row[0] for row in conn.execute("SELECT id FROM users")}


def rows_for(db_file: Path, user_id: int) -> dict[str, int]:
    with sqlite3.connect(db_file) as conn:
        return {t: conn.execute(f"SELECT COUNT(*) FROM {t} WHERE user_id = ?", (user_id,)).fetchone()[0] for t in USER_TABLES}


def test_never_used_guest_is_deleted_after_empty_days(env):
    client, db = env
    old_empty, _ = new_guest(client)
    young_empty, _ = new_guest(client)
    age_account(db, old_empty, 8)
    age_account(db, young_empty, 6)

    assert purge(db) == 1
    assert old_empty not in user_ids(db)
    assert young_empty in user_ids(db)


def test_guest_who_studied_is_kept_until_idle_days(env):
    client, db = env
    recent, _ = new_guest(client)
    stale, _ = new_guest(client)
    age_account(db, recent, 200)
    add_study_log(db, recent, 89)
    age_account(db, stale, 200)
    add_study_log(db, stale, 91)

    assert purge(db) == 1
    assert recent in user_ids(db)
    assert stale not in user_ids(db)


def test_question_edits_and_badges_count_as_activity(env):
    client, db = env
    edited, _ = new_guest(client)
    badged, _ = new_guest(client)
    age_account(db, edited, 30)
    age_account(db, badged, 30)
    with sqlite3.connect(db) as conn:
        conn.execute("UPDATE questions SET updated_at = ? WHERE id = (SELECT MIN(id) FROM questions WHERE user_id = ?)", (ago(20), edited))
        conn.execute("INSERT INTO user_badges (user_id, badge_code, unlocked_at) VALUES (?, 'first_step', ?)", (badged, ago(20)))

    assert purge(db) == 0


def test_real_accounts_are_never_deleted(env):
    client, db = env
    res = client.post("/api/auth/register", json={"email": "real@example.com", "username": "Real", "password": "secret123"})
    assert res.status_code == 201
    real_id = res.json()["user"]["id"]
    age_account(db, real_id, 1000)

    assert purge(db, empty_days=1, idle_days=1) == 0
    assert real_id in user_ids(db)


def test_deleted_guest_leaves_no_rows_and_its_token_stops_working(env):
    client, db = env
    gid, token = new_guest(client)
    age_account(db, gid, 200)
    add_study_log(db, gid, 120)
    with sqlite3.connect(db) as conn:
        conn.execute("INSERT INTO study_sessions (user_id, mode, created_at) VALUES (?, 'flashcard', ?)", (gid, ago(120)))
        conn.execute("INSERT INTO user_badges (user_id, badge_code, unlocked_at) VALUES (?, 'first_step', ?)", (gid, ago(120)))
        conn.execute(
            "INSERT INTO analysis_history (user_id, raw_input, detected_topics_json, generated_count, accuracy_score, provider_used, created_at)"
            " VALUES (?, 'x', '[]', 0, 0, 'builtin', ?)",
            (gid, ago(120)),
        )
    assert all(count > 0 for count in rows_for(db, gid).values())

    assert purge(db) == 1
    assert rows_for(db, gid) == {t: 0 for t in USER_TABLES}
    assert client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"}).status_code == 401


def test_dry_run_counts_without_deleting(env):
    client, db = env
    gid, _ = new_guest(client)
    age_account(db, gid, 30)

    assert purge(db, dry_run=True) == 1
    assert gid in user_ids(db)


def test_cli_uses_configured_database(env, capsys: pytest.CaptureFixture[str]):
    client, db = env
    gid, _ = new_guest(client)
    with sqlite3.connect(db) as conn:  # relative to the real clock: the CLI uses datetime.now()
        old = (datetime.now(timezone.utc) - timedelta(days=30)).isoformat()
        conn.execute("UPDATE users SET created_at = ? WHERE id = ?", (old, gid))
        conn.execute("UPDATE questions SET created_at = ?, updated_at = ? WHERE user_id = ?", (old, old, gid))

    from app.guests import main

    assert main(["--dry-run"]) == 0
    assert "would delete 1 guest account(s)" in capsys.readouterr().out
    assert main([]) == 0
    assert "deleted 1 guest account(s)" in capsys.readouterr().out
    assert gid not in user_ids(db)


def test_cli_rejects_non_positive_days():
    from app.guests import main

    with pytest.raises(SystemExit):
        main(["--idle-days", "0"])
