"""P12: the first-run guide is shown once to new accounts and never to accounts that existed before it."""

from __future__ import annotations

import sqlite3
import threading
import time
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.auth import DEMO_USER_EMAIL, create_access_token
from app.database import init_db


@pytest.fixture()
def env(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    db_file = tmp_path / "p12.db"
    monkeypatch.setenv("LEARNING_LAB_DB_PATH", str(db_file))

    from app import config
    from app.main import create_app

    monkeypatch.setattr(config, "DB_PATH", db_file)
    with TestClient(create_app()) as client:
        yield client, db_file


def auth(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def register(client: TestClient, email: str = "lan@example.com") -> tuple[dict, str]:
    res = client.post("/api/auth/register", json={"email": email, "username": "Lan", "password": "secret123"})
    assert res.status_code == 201, res.text
    return res.json()["user"], res.json()["access_token"]


def old_database(path: Path) -> None:
    """A database as the app created it before P12: no onboarded_at column, one existing user."""
    with sqlite3.connect(path) as conn:
        conn.execute(
            """CREATE TABLE users (
                id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT UNIQUE NOT NULL, username TEXT NOT NULL,
                title TEXT NOT NULL DEFAULT 'Laravel Architect', password_hash TEXT NOT NULL,
                avatar_url TEXT NOT NULL DEFAULT '', xp INTEGER NOT NULL DEFAULT 0, level INTEGER NOT NULL DEFAULT 1,
                streak_days INTEGER NOT NULL DEFAULT 0, last_study_date TEXT, daily_goal INTEGER NOT NULL DEFAULT 10,
                reminder_time TEXT NOT NULL DEFAULT '20:00', reminder_enabled INTEGER NOT NULL DEFAULT 1,
                preferred_topics TEXT NOT NULL DEFAULT '[]', ai_provider TEXT NOT NULL DEFAULT 'builtin',
                created_at TEXT NOT NULL
            )"""
        )
        conn.execute(
            "INSERT INTO users (email, username, password_hash, created_at) VALUES ('old@example.com', 'Cũ', 'x', '2026-11-01T00:00:00+00:00')"
        )


def columns(path: Path) -> list[str]:
    with sqlite3.connect(path) as conn:
        return [r[1] for r in conn.execute("PRAGMA table_info(users)")]


def test_existing_accounts_count_as_onboarded_after_migration(tmp_path: Path):
    db = tmp_path / "old.db"
    old_database(db)
    init_db(db)
    with sqlite3.connect(db) as conn:
        assert conn.execute("SELECT onboarded_at FROM users WHERE email = 'old@example.com'").fetchone()[0] == "2026-11-01T00:00:00+00:00"
    init_db(db)  # running again (every restart) changes nothing
    assert columns(db).count("onboarded_at") == 1


def test_two_processes_migrating_at_once_add_the_column_once(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    db = tmp_path / "old.db"
    old_database(db)
    errors: list[BaseException] = []

    from app import database

    real = database._user_columns

    def slow_columns(conn):  # widen the check-then-alter window so a missing lock shows up every run
        found = real(conn)
        time.sleep(0.3)
        return found

    monkeypatch.setattr(database, "_user_columns", slow_columns)

    def start() -> None:
        try:
            init_db(db)
        except BaseException as exc:  # noqa: BLE001 - report any failure from the thread
            errors.append(exc)

    threads = [threading.Thread(target=start) for _ in range(4)]
    for t in threads:
        t.start()
    for t in threads:
        t.join()
    assert errors == []
    assert columns(db).count("onboarded_at") == 1


def test_new_accounts_start_without_the_guide_done(env):
    client, _ = env
    user, _ = register(client)
    assert user["onboarded"] is False
    guest = client.post("/api/auth/guest").json()["user"]
    assert guest["onboarded"] is False


def test_finishing_the_guide_is_saved_with_the_choices(env):
    client, _ = env
    _, token = register(client)
    res = client.patch(
        "/api/auth/me",
        headers=auth(token),
        json={"onboarded": True, "daily_goal": 20, "preferred_topics": ["Database & SQL"], "reminder_enabled": False},
    )
    assert res.status_code == 200, res.text
    body = res.json()
    assert (body["onboarded"], body["daily_goal"], body["preferred_topics"], body["reminder_enabled"]) == (
        True, 20, ["Database & SQL"], False,
    )
    assert client.get("/api/auth/me", headers=auth(token)).json()["onboarded"] is True


def test_finishing_twice_keeps_the_first_time(env):
    client, db_file = env
    user, token = register(client)
    client.patch("/api/auth/me", headers=auth(token), json={"onboarded": True})
    with sqlite3.connect(db_file) as conn:
        first = conn.execute("SELECT onboarded_at FROM users WHERE id = ?", (user["id"],)).fetchone()[0]
    client.patch("/api/auth/me", headers=auth(token), json={"onboarded": True})
    with sqlite3.connect(db_file) as conn:
        assert conn.execute("SELECT onboarded_at FROM users WHERE id = ?", (user["id"],)).fetchone()[0] == first


def test_the_guide_cannot_be_reset_from_the_client(env):
    client, _ = env
    _, token = register(client)
    client.patch("/api/auth/me", headers=auth(token), json={"onboarded": True})
    res = client.patch("/api/auth/me", headers=auth(token), json={"onboarded": False})
    assert res.status_code == 422
    assert res.json()["detail"][0]["msg"].startswith("Hoàn tất hướng dẫn")
    assert client.get("/api/auth/me", headers=auth(token)).json()["onboarded"] is True


def test_upgrading_a_guest_keeps_the_guide_done(env):
    client, _ = env
    guest = client.post("/api/auth/guest").json()["access_token"]
    client.patch("/api/auth/me", headers=auth(guest), json={"onboarded": True})
    res = client.post("/api/auth/upgrade", headers=auth(guest),
                      json={"email": "lan@example.com", "username": "Lan", "password": "secret123"})
    assert res.status_code == 200 and res.json()["user"]["onboarded"] is True


def test_a_restart_on_a_current_database_takes_no_write_lock(tmp_path: Path):
    """Review P12 N6: every worker restart used to wait for the write lock even with nothing to migrate."""
    from app.database import _migrate

    db = tmp_path / "current.db"
    init_db(db)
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


def test_old_accounts_see_no_guide_through_the_api(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    """Review P12 N7: after the migration, /me of an account from before P12 says the guide is done."""
    db = tmp_path / "old.db"
    old_database(db)
    monkeypatch.setenv("LEARNING_LAB_DB_PATH", str(db))
    from app import config
    from app.main import create_app

    monkeypatch.setattr(config, "DB_PATH", db)
    with TestClient(create_app()) as client:
        token = create_access_token(1, "old@example.com")
        me = client.get("/api/auth/me", headers=auth(token))
        assert me.status_code == 200, me.text
        assert me.json()["onboarded"] is True


def test_the_demo_account_starts_with_the_guide_done(env):
    """Review P12 N7: the dev demo account (seed) never shows the guide."""
    _, db_file = env
    with sqlite3.connect(db_file) as conn:
        assert conn.execute("SELECT onboarded_at FROM users WHERE email = ?", (DEMO_USER_EMAIL,)).fetchone()[0] is not None


def test_preferred_topics_are_bounded(env):
    """Review P12 N10: the guide now writes preferred_topics, so a client cannot store an unbounded list."""
    client, _ = env
    _, token = register(client)
    too_many = client.patch("/api/auth/me", headers=auth(token), json={"preferred_topics": [f"Chủ đề {i}" for i in range(21)]})
    assert too_many.status_code == 422 and "tối đa 20" in too_many.json()["detail"][0]["msg"]
    too_long = client.patch("/api/auth/me", headers=auth(token), json={"preferred_topics": ["x" * 81]})
    assert too_long.status_code == 422 and "tối đa 80" in too_long.json()["detail"][0]["msg"]
    ok = client.patch("/api/auth/me", headers=auth(token), json={"preferred_topics": ["OOP & Design Patterns"] * 20})
    assert ok.status_code == 200
