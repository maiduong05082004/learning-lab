"""P9: a guest becomes a registered account in place (same id), keeping all progress."""

from __future__ import annotations

import sqlite3
from datetime import datetime, timedelta, timezone
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

PROGRESS_TABLES = ("questions", "study_sessions", "study_logs", "user_badges")


@pytest.fixture()
def env(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    db_file = tmp_path / "p9.db"
    monkeypatch.setenv("LEARNING_LAB_DB_PATH", str(db_file))

    from app import config
    from app.main import create_app

    monkeypatch.setattr(config, "DB_PATH", db_file)
    with TestClient(create_app()) as client:
        yield client, db_file


def auth(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def guest_with_progress(client: TestClient) -> tuple[dict, str]:
    res = client.post("/api/auth/guest")
    user, token = res.json()["user"], res.json()["access_token"]
    qid = client.get("/api/questions", headers=auth(token)).json()["items"][0]["id"]
    assert client.post("/api/study/answer", headers=auth(token), json={"question_id": qid, "quality": 5, "mode": "flashcard"}).status_code == 200
    session = {"mode": "flashcard", "category": "All", "total_questions": 1, "correct_count": 1, "xp_earned": 20, "duration_seconds": 9}
    assert client.post("/api/study/sessions", headers=auth(token), json=session).status_code == 201
    return user, token


def progress(db_file: Path, user_id: int) -> dict[str, int]:
    with sqlite3.connect(db_file) as conn:
        counts = {t: conn.execute(f"SELECT COUNT(*) FROM {t} WHERE user_id = ?", (user_id,)).fetchone()[0] for t in PROGRESS_TABLES}
        counts["xp"] = conn.execute("SELECT xp FROM users WHERE id = ?", (user_id,)).fetchone()[0]
    return counts


def test_upgrade_keeps_id_and_progress_and_enables_login(env):
    client, db = env
    guest, token = guest_with_progress(client)
    assert guest["is_guest"] is True
    before = progress(db, guest["id"])
    assert before["study_logs"] > 0 and before["study_sessions"] > 0 and before["xp"] > 0

    res = client.post("/api/auth/upgrade", headers=auth(token),
                      json={"email": "  New.Learner@Example.COM ", "username": " Lan ", "password": "secret123"})
    assert res.status_code == 200
    body = res.json()
    assert body["user"]["id"] == guest["id"]
    assert body["user"]["is_guest"] is False
    assert body["user"]["email"] == "new.learner@example.com"
    assert body["user"]["username"] == "Lan"
    assert progress(db, guest["id"]) == before

    login = client.post("/api/auth/login", json={"email": "new.learner@example.com", "password": "secret123"})
    assert login.status_code == 200
    assert login.json()["user"]["id"] == guest["id"]
    assert client.get("/api/auth/me", headers=auth(body["access_token"])).json()["is_guest"] is False


def test_upgrade_to_taken_email_is_409_and_guest_unchanged(env):
    client, db = env
    client.post("/api/auth/register", json={"email": "taken@example.com", "username": "Taken", "password": "secret123"})
    guest, token = guest_with_progress(client)

    res = client.post("/api/auth/upgrade", headers=auth(token),
                      json={"email": "TAKEN@example.com", "username": "Lan", "password": "secret123"})
    assert res.status_code == 409
    me = client.get("/api/auth/me", headers=auth(token)).json()
    assert me["is_guest"] is True
    assert me["email"] == guest["email"]


def test_upgrade_rejects_guest_domain_email(env):
    client, _ = env
    _, token = guest_with_progress(client)
    res = client.post("/api/auth/upgrade", headers=auth(token),
                      json={"email": "guest-abc@guest.learninglab.local", "username": "Lan", "password": "secret123"})
    assert res.status_code == 422


def test_registered_account_cannot_upgrade(env):
    client, _ = env
    reg = client.post("/api/auth/register", json={"email": "real@example.com", "username": "Real", "password": "secret123"})
    assert reg.json()["user"]["is_guest"] is False
    res = client.post("/api/auth/upgrade", headers=auth(reg.json()["access_token"]),
                      json={"email": "other@example.com", "username": "Real", "password": "secret123"})
    assert res.status_code == 409


@pytest.mark.parametrize(
    "payload",
    [
        {"email": "a@b.co", "username": "Lan", "password": "123"},
        {"email": "a@b.co", "username": "L", "password": "secret123"},
        {"email": "a@b.co", "username": "Lan"},
        {},
    ],
)
def test_upgrade_validates_input_with_422(env, payload):
    client, _ = env
    _, token = guest_with_progress(client)
    assert client.post("/api/auth/upgrade", headers=auth(token), json=payload).status_code == 422


def test_upgrade_requires_a_token(env):
    client, _ = env
    res = client.post("/api/auth/upgrade", json={"email": "a@b.co", "username": "Lan", "password": "secret123"})
    assert res.status_code == 401


def test_upgraded_account_is_never_cleaned_up(env):
    client, db = env
    guest, token = guest_with_progress(client)
    client.post("/api/auth/upgrade", headers=auth(token), json={"email": "keep@example.com", "username": "Lan", "password": "secret123"})
    old = (datetime.now(timezone.utc) - timedelta(days=1000)).isoformat()
    with sqlite3.connect(db) as conn:
        for table, column in (("users", "created_at"), ("questions", "updated_at"), ("study_logs", "reviewed_at"),
                              ("study_sessions", "created_at"), ("user_badges", "unlocked_at")):
            key = "id" if table == "users" else "user_id"
            conn.execute(f"UPDATE {table} SET {column} = ? WHERE {key} = ?", (old, guest["id"]))

    from app.database import db_session
    from app.guests import purge_abandoned_guests

    with db_session(db) as conn:
        assert purge_abandoned_guests(conn, now=datetime.now(timezone.utc), empty_days=1, idle_days=1) == 0
