"""Tests for DELETE /api/auth/me (account deletion & cascading cleanup)."""

from __future__ import annotations

from pathlib import Path

import pytest
from fastapi.testclient import TestClient


@pytest.fixture()
def client_and_db(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    db_file = tmp_path / "test_p3_delete.db"
    monkeypatch.setenv("LEARNING_LAB_DB_PATH", str(db_file))

    from app import config
    from app.main import create_app

    monkeypatch.setattr(config, "DB_PATH", db_file)
    app = create_app()
    with TestClient(app) as test_client:
        yield test_client, db_file


def _populate_user_data(client: TestClient, headers: dict[str, str]) -> None:
    # Create a custom question
    q_res = client.post(
        "/api/questions",
        headers=headers,
        json={
            "category": "Laravel Advanced",
            "topic_tag": "DI",
            "question": "What is Service Container in Laravel?",
            "hint": "IoC",
            "answer": "A tool for managing class dependencies and performing dependency injection.",
        },
    )
    assert q_res.status_code == 201
    q_id = q_res.json()["question"]["id"]

    # Answer a study question (creates study_logs and potentially user_badges)
    ans_res = client.post(
        "/api/study/answer",
        headers=headers,
        json={"question_id": q_id, "quality": 5, "mode": "flashcard"},
    )
    assert ans_res.status_code == 200

    # Complete a study session (creates study_sessions)
    sess_res = client.post(
        "/api/study/sessions",
        headers=headers,
        json={
            "mode": "flashcard",
            "category": "Laravel Advanced",
            "total_questions": 1,
            "correct_count": 1,
            "xp_earned": 20,
            "duration_seconds": 15,
        },
    )
    assert sess_res.status_code == 201

    # Run analyzer (creates analysis_history)
    ana_res = client.post(
        "/api/analyze",
        headers=headers,
        json={
            "raw_text": (
                "class PaymentService {\n"
                "  public function __construct(private Gateway $gw) {}\n"
                "  public function pay(): void { $this->gw->charge(); }\n"
                "}"
            ),
            "max_questions": 2,
        },
    )
    assert ana_res.status_code == 200


def _count_user_rows(db_file: Path, user_id: int) -> dict[str, int]:
    from app.database import get_connection

    conn = get_connection(db_file)
    try:
        return {
            "users": conn.execute("SELECT COUNT(*) FROM users WHERE id = ?", (user_id,)).fetchone()[0],
            "questions": conn.execute("SELECT COUNT(*) FROM questions WHERE user_id = ?", (user_id,)).fetchone()[0],
            "study_sessions": conn.execute("SELECT COUNT(*) FROM study_sessions WHERE user_id = ?", (user_id,)).fetchone()[0],
            "study_logs": conn.execute("SELECT COUNT(*) FROM study_logs WHERE user_id = ?", (user_id,)).fetchone()[0],
            "user_badges": conn.execute("SELECT COUNT(*) FROM user_badges WHERE user_id = ?", (user_id,)).fetchone()[0],
            "analysis_history": conn.execute("SELECT COUNT(*) FROM analysis_history WHERE user_id = ?", (user_id,)).fetchone()[0],
        }
    finally:
        conn.close()


def test_delete_regular_user_happy_path_and_cleanup(client_and_db):
    client, db_file = client_and_db

    # Create another user to ensure deletion is strictly scoped
    other = client.post(
        "/api/auth/register",
        json={
            "email": "keep@learninglab.dev",
            "username": "KeepMe",
            "password": "secret123",
        },
    )
    assert other.status_code == 201
    other_id = other.json()["user"]["id"]

    reg = client.post(
        "/api/auth/register",
        json={
            "email": "delete-me@learninglab.dev",
            "username": "DeleteMe",
            "password": "mypassword123",
        },
    )
    assert reg.status_code == 201
    token = reg.json()["access_token"]
    user_id = reg.json()["user"]["id"]
    headers = {"Authorization": f"Bearer {token}"}

    _populate_user_data(client, headers)

    before = _count_user_rows(db_file, user_id)
    assert before["users"] == 1
    assert before["questions"] >= 1
    assert before["study_sessions"] == 1
    assert before["study_logs"] == 1
    assert before["analysis_history"] == 1

    res = client.request("DELETE", "/api/auth/me", headers=headers, json={"password": "mypassword123"})
    assert res.status_code == 200
    assert res.json() == {"deleted": True}

    after = _count_user_rows(db_file, user_id)
    assert all(count == 0 for count in after.values()), f"Orphan rows left: {after}"

    # Old token is now rejected with 401
    me_res = client.get("/api/auth/me", headers=headers)
    assert me_res.status_code == 401

    # Login with old credentials fails
    login_res = client.post(
        "/api/auth/login",
        json={"email": "delete-me@learninglab.dev", "password": "mypassword123"},
    )
    assert login_res.status_code == 401

    # Other user is untouched
    assert _count_user_rows(db_file, other_id)["users"] == 1


def test_delete_regular_user_wrong_or_missing_password(client_and_db):
    client, db_file = client_and_db
    reg = client.post(
        "/api/auth/register",
        json={
            "email": "protected@learninglab.dev",
            "username": "Protected",
            "password": "correct-password",
        },
    )
    assert reg.status_code == 201
    token = reg.json()["access_token"]
    user_id = reg.json()["user"]["id"]
    headers = {"Authorization": f"Bearer {token}"}

    # Wrong password -> 403
    wrong = client.request("DELETE", "/api/auth/me", headers=headers, json={"password": "wrong-password"})
    assert wrong.status_code == 403

    # Missing password -> 422
    missing = client.request("DELETE", "/api/auth/me", headers=headers, json={})
    assert missing.status_code == 422

    # User still exists and token still works
    assert _count_user_rows(db_file, user_id)["users"] == 1
    assert client.get("/api/auth/me", headers=headers).status_code == 200


def test_delete_guest_user_without_password(client_and_db):
    client, db_file = client_and_db
    guest = client.post("/api/auth/guest")
    assert guest.status_code == 200
    token = guest.json()["access_token"]
    user_id = guest.json()["user"]["id"]
    headers = {"Authorization": f"Bearer {token}"}

    _populate_user_data(client, headers)

    # Guest can delete without password (no body)
    res = client.delete("/api/auth/me", headers=headers)
    assert res.status_code == 200
    assert res.json() == {"deleted": True}

    after = _count_user_rows(db_file, user_id)
    assert all(count == 0 for count in after.values()), f"Orphan rows left: {after}"

    # Old guest token is rejected with 401
    assert client.get("/api/auth/me", headers=headers).status_code == 401


def test_delete_unauthenticated_returns_401(client_and_db):
    client, _ = client_and_db
    res = client.delete("/api/auth/me")
    assert res.status_code == 401


def test_delete_regular_user_with_guest_prefix_still_requires_password(client_and_db):
    client, _ = client_and_db
    # Cannot register with reserved guest domain
    bad_reg = client.post(
        "/api/auth/register",
        json={
            "email": "guest-spoof@guest.learninglab.local",
            "username": "Spoof",
            "password": "password123",
        },
    )
    assert bad_reg.status_code == 422

    # Regular user whose email happens to start with "guest-" still needs password
    reg = client.post(
        "/api/auth/register",
        json={
            "email": "guest-user@example.com",
            "username": "GuestPrefixUser",
            "password": "password123",
        },
    )
    assert reg.status_code == 201
    headers = {"Authorization": f"Bearer {reg.json()['access_token']}"}

    missing = client.request("DELETE", "/api/auth/me", headers=headers, json={})
    assert missing.status_code == 422

    ok = client.request("DELETE", "/api/auth/me", headers=headers, json={"password": "password123"})
    assert ok.status_code == 200
    assert ok.json() == {"deleted": True}


def test_update_profile_reminder_time_validation(client_and_db):
    client, _ = client_and_db
    guest = client.post("/api/auth/guest")
    assert guest.status_code == 200
    headers = {"Authorization": f"Bearer {guest.json()['access_token']}"}

    for valid_time in ("00:00", "08:30", "23:59"):
        res = client.patch("/api/auth/me", headers=headers, json={"reminder_time": valid_time})
        assert res.status_code == 200, f"Expected 200 for {valid_time}, got {res.status_code}"
        assert res.json()["reminder_time"] == valid_time

    for invalid_time in ("25:99", "24:00", "12:60", "9:30", "ab:cd"):
        res = client.patch("/api/auth/me", headers=headers, json={"reminder_time": invalid_time})
        assert res.status_code == 422, f"Expected 422 for {invalid_time}, got {res.status_code}"
