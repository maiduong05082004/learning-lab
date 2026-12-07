"""Fix round for review P8-P9: each test reproduces one finding (failed before the fix)."""

from __future__ import annotations

import sqlite3
from datetime import datetime, timedelta, timezone
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

NOW = datetime(2027, 6, 1, 12, 0, tzinfo=timezone.utc)


@pytest.fixture()
def env(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    db_file = tmp_path / "fix.db"
    monkeypatch.setenv("LEARNING_LAB_DB_PATH", str(db_file))

    from app import config
    from app.main import create_app

    monkeypatch.setattr(config, "DB_PATH", db_file)
    app = create_app()
    with TestClient(app, raise_server_exceptions=False) as client:
        yield client, db_file, app


def guest(client: TestClient) -> tuple[dict, dict[str, str]]:
    res = client.post("/api/auth/guest").json()
    return res["user"], {"Authorization": f"Bearer {res['access_token']}"}


# --- M1: every foreign-key child column is indexed, so ON DELETE CASCADE never scans a table ---

def test_every_foreign_key_column_is_indexed(env):
    _, db, _ = env
    with sqlite3.connect(db) as conn:
        tables = [r[0] for r in conn.execute("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'")]
        missing = []
        for table in tables:
            leading = set()
            for idx in conn.execute(f"PRAGMA index_list({table})"):
                first = conn.execute(f"PRAGMA index_info({idx[1]})").fetchone()
                if first:
                    leading.add(first[2])
            for fk in conn.execute(f"PRAGMA foreign_key_list({table})"):
                if fk[3] not in leading:
                    missing.append(f"{table}.{fk[3]}")
    assert missing == []


def test_cleanup_deletes_one_guest_per_transaction(env, monkeypatch: pytest.MonkeyPatch):
    """Short write transactions: the API never waits on the whole cleanup."""
    client, db, _ = env
    ids = [guest(client)[0]["id"] for _ in range(3)]
    old = (NOW - timedelta(days=30)).isoformat()
    with sqlite3.connect(db) as conn:
        conn.execute("UPDATE users SET created_at = ?", (old,))
        conn.execute("UPDATE questions SET created_at = ?, updated_at = ?", (old, old))

    from app import guests
    from app.database import get_connection

    commits = []
    conn = get_connection(db)
    real_commit = conn.commit

    class Spy:
        def __getattr__(self, name):
            return getattr(conn, name)

        def commit(self):
            commits.append(1)
            real_commit()

    assert guests.purge_abandoned_guests(Spy(), now=NOW) == 3
    conn.close()
    assert len(commits) >= len(ids)


# --- M2: lone UTF-16 surrogates are rejected with 422 instead of crashing with 500 ---

@pytest.mark.parametrize(
    "method, path, body",
    [
        ("post", "/api/auth/upgrade", '{"email":"ok@b.co","username":"Lan\\udfff","password":"secret123"}'),
        ("post", "/api/auth/upgrade", '{"email":"ok\\ud800@b.co","username":"Lan","password":"secret123"}'),
        ("post", "/api/auth/upgrade", '{"email":"ok@b.co","username":"Lan","password":"secret\\ud800"}'),
        ("post", "/api/auth/login", '{"email":"a@b.co","password":"x\\ud800"}'),
        ("post", "/api/auth/register", '{"email":"r@b.co","username":"Lan\\ud800","password":"secret123"}'),
        ("patch", "/api/auth/me", '{"username":"ab\\ud800"}'),
        ("patch", "/api/auth/me", '{"preferred_topics":["PHP\\ud800"]}'),
        ("post", "/api/questions", '{"category":"PHP\\ud800","question":"hello?","answer":"ok"}'),
        ("post", "/api/analyze", '{"raw_text":"class A { function b() {} } \\ud800"}'),
    ],
)
def test_lone_surrogates_are_422(env, method: str, path: str, body: str):
    client, _, _ = env
    _, headers = guest(client)
    res = getattr(client, method)(path, headers={**headers, "Content-Type": "application/json"}, content=body)
    assert res.status_code == 422


def test_normal_unicode_still_accepted(env):
    client, _, _ = env
    _, headers = guest(client)
    res = client.post("/api/auth/upgrade", headers=headers,
                      json={"email": "lan@example.com", "username": "Nguyễn Lan 🌸", "password": "mật khẩu 123"})
    assert res.status_code == 200
    assert res.json()["user"]["username"] == "Nguyễn Lan 🌸"
    assert client.post("/api/auth/login", json={"email": "lan@example.com", "password": "mật khẩu 123"}).status_code == 200


# --- S3: whitespace-only email/username are rejected (length counted after stripping) ---

@pytest.mark.parametrize(
    "path, payload",
    [
        ("/api/auth/upgrade", {"email": "      ", "username": "Lan", "password": "secret123"}),
        ("/api/auth/upgrade", {"email": "a@b.co", "username": "     ", "password": "secret123"}),
        ("/api/auth/register", {"email": "      ", "username": "Lan", "password": "secret123"}),
        ("/api/auth/register", {"email": "a@b.co", "username": "     ", "password": "secret123"}),
    ],
)
def test_blank_identity_fields_are_422(env, path: str, payload: dict):
    client, _, _ = env
    _, headers = guest(client)
    assert client.post(path, headers=headers, json=payload).status_code == 422


# --- S2: registering from a guest session keeps progress (upgrade carries the title too) ---

def test_upgrade_can_set_title_and_keeps_it_otherwise(env):
    client, _, _ = env
    _, h1 = guest(client)
    with_title = client.post("/api/auth/upgrade", headers=h1,
                             json={"email": "t1@example.com", "username": "Lan", "password": "secret123", "title": "SOLID Ninja"})
    assert with_title.json()["user"]["title"] == "SOLID Ninja"

    g2, h2 = guest(client)
    without = client.post("/api/auth/upgrade", headers=h2, json={"email": "t2@example.com", "username": "Lan", "password": "secret123"})
    assert without.json()["user"]["title"] == g2["title"]


# --- NIT: two upgrades racing on one guest: only the first wins, the second gets 409 ---

def test_racing_upgrade_with_stale_guest_row_is_409(env):
    client, db, app = env
    g, headers = guest(client)
    with sqlite3.connect(db) as conn:
        conn.row_factory = sqlite3.Row
        stale = dict(conn.execute("SELECT * FROM users WHERE id = ?", (g["id"],)).fetchone())
    assert client.post("/api/auth/upgrade", headers=headers,
                       json={"email": "first@example.com", "username": "Lan", "password": "secret123"}).status_code == 200

    from app.auth import get_current_user

    app.dependency_overrides[get_current_user] = lambda: stale  # second request authenticated before the first committed
    try:
        res = client.post("/api/auth/upgrade", headers=headers,
                          json={"email": "second@example.com", "username": "Lan", "password": "secret123"})
    finally:
        app.dependency_overrides.clear()
    assert res.status_code == 409
    assert client.post("/api/auth/login", json={"email": "first@example.com", "password": "secret123"}).status_code == 200


# --- S1: activity in study_sessions / analysis_history keeps a guest; DELETE re-checks the guest filter ---

def _aged_guest(client: TestClient, db: Path, days: int) -> int:
    gid = guest(client)[0]["id"]
    old = (NOW - timedelta(days=days)).isoformat()
    with sqlite3.connect(db) as conn:
        conn.execute("UPDATE users SET created_at = ? WHERE id = ?", (old, gid))
        conn.execute("UPDATE questions SET created_at = ?, updated_at = ? WHERE user_id = ?", (old, old, gid))
    return gid


def test_session_or_analysis_activity_keeps_guest(env):
    client, db, _ = env
    by_session = _aged_guest(client, db, 200)
    by_analysis = _aged_guest(client, db, 200)
    recent = (NOW - timedelta(days=10)).isoformat()
    with sqlite3.connect(db) as conn:
        conn.execute("INSERT INTO study_sessions (user_id, mode, created_at) VALUES (?, 'quiz', ?)", (by_session, recent))
        conn.execute(
            "INSERT INTO analysis_history (user_id, raw_input, detected_topics_json, generated_count, accuracy_score, provider_used, created_at)"
            " VALUES (?, 'x', '[]', 0, 0, 'builtin', ?)",
            (by_analysis, recent),
        )

    from app.database import db_session
    from app.guests import purge_abandoned_guests

    with db_session(db) as conn:
        assert purge_abandoned_guests(conn, now=NOW) == 0


def test_guest_upgraded_between_find_and_delete_is_kept(env, monkeypatch: pytest.MonkeyPatch):
    client, db, _ = env
    upgraded = _aged_guest(client, db, 30)
    abandoned = _aged_guest(client, db, 30)
    with sqlite3.connect(db) as conn:  # the guest registers after the scan picked it
        conn.execute("UPDATE users SET email = 'now-real@example.com' WHERE id = ?", (upgraded,))

    from app import guests
    from app.database import db_session

    monkeypatch.setattr(guests, "find_abandoned_guests", lambda *a, **k: [upgraded, abandoned])
    with db_session(db) as conn:
        assert guests.purge_abandoned_guests(conn, now=NOW) == 1  # counts real deletions only
    with sqlite3.connect(db) as conn:
        assert conn.execute("SELECT COUNT(*) FROM users WHERE id = ?", (upgraded,)).fetchone()[0] == 1
        assert conn.execute("SELECT COUNT(*) FROM users WHERE id = ?", (abandoned,)).fetchone()[0] == 0


# --- NIT: CLI with a wrong database path fails cleanly and creates nothing ---

def test_cli_refuses_missing_database(tmp_path: Path, monkeypatch: pytest.MonkeyPatch, capsys: pytest.CaptureFixture[str]):
    from app import config
    from app.guests import main

    missing = tmp_path / "nope" / "learning_lab.db"
    monkeypatch.setattr(config, "DB_PATH", missing)
    assert main([]) == 1
    assert "database not found" in capsys.readouterr().err
    assert not missing.exists() and not missing.parent.exists()
