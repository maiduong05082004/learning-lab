"""End-to-end API tests for Learning Lab backend."""

from __future__ import annotations

import os
from pathlib import Path

import pytest
from fastapi.testclient import TestClient


@pytest.fixture()
def client(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    db_file = tmp_path / "test_learning_lab.db"
    monkeypatch.setenv("LEARNING_LAB_DB_PATH", str(db_file))

    from app import config
    from app.main import create_app

    monkeypatch.setattr(config, "DB_PATH", db_file)
    app = create_app()
    with TestClient(app) as test_client:
        yield test_client


def test_health_and_guest_demo(client: TestClient):
    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"

    guest = client.post("/api/auth/guest")
    assert guest.status_code == 200
    data = guest.json()
    assert data["token_type"] == "bearer"
    assert data["user"]["email"].startswith("guest-")
    assert data["user"]["level"] == 1
    assert data["user"]["current_level_xp"] == 0
    assert data["user"]["next_level_xp"] == 250
    assert data["user"]["vault_count"] >= 15


def test_register_login_and_profile_update(client: TestClient):
    reg = client.post(
        "/api/auth/register",
        json={
            "email": "tester@learninglab.dev",
            "username": "Tester",
            "password": "password123",
            "title": "Backend Engineer",
        },
    )
    assert reg.status_code == 201
    token = reg.json()["access_token"]
    assert reg.json()["user"]["vault_count"] == 6

    bad_login = client.post(
        "/api/auth/login",
        json={"email": "tester@learninglab.dev", "password": "wrong"},
    )
    assert bad_login.status_code == 401

    good_login = client.post(
        "/api/auth/login",
        json={"email": "tester@learninglab.dev", "password": "password123"},
    )
    assert good_login.status_code == 200

    headers = {"Authorization": f"Bearer {token}"}
    patch = client.patch(
        "/api/auth/me",
        headers=headers,
        json={"daily_goal": 20, "reminder_time": "21:30", "reminder_enabled": True},
    )
    assert patch.status_code == 200
    assert patch.json()["daily_goal"] == 20
    assert patch.json()["reminder_time"] == "21:30"


def test_analyzer_bulk_save_and_vault_crud(client: TestClient):
    token = client.post("/api/auth/guest").json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    analyze_res = client.post(
        "/api/analyze",
        headers=headers,
        json={
            "raw_text": (
                "class OrderController {\n"
                "  public function __construct(private PaymentGateway $gateway) {}\n"
                "  public function store(StoreOrderRequest $request) {\n"
                "    // SOLID Single Responsibility & Laravel Service Container Dependency Injection\n"
                "  }\n"
                "}"
            ),
            "max_questions": 4,
        },
    )
    assert analyze_res.status_code == 200
    analyzed = analyze_res.json()
    assert len(analyzed["cards"]) >= 2
    assert analyzed["accuracy_score"] >= 90

    bulk = client.post(
        "/api/questions/bulk",
        headers=headers,
        json={"questions": analyzed["cards"]},
    )
    assert bulk.status_code == 201
    saved_ids = [item["id"] for item in bulk.json()["saved"]]
    assert len(saved_ids) == len(analyzed["cards"])

    # Create manual card, edit, search, and delete
    created = client.post(
        "/api/questions",
        headers=headers,
        json={
            "category": "PHP Basics",
            "topic_tag": "Composer",
            "question": "PSR-4 autoloading hoạt động như thế nào?",
            "hint": "Ánh xạ namespace tới thư mục.",
            "answer": "PSR-4 ánh xạ trực tiếp prefix namespace tới đường dẫn thư mục nguồn.",
        },
    )
    assert created.status_code == 201
    qid = created.json()["question"]["id"]

    listing = client.get("/api/questions", headers=headers, params={"search": "PSR-4"})
    assert listing.status_code == 200
    assert listing.json()["total"] == 1

    updated = client.patch(
        f"/api/questions/{qid}",
        headers=headers,
        json={"difficulty": "advanced"},
    )
    assert updated.status_code == 200
    assert updated.json()["difficulty"] == "advanced"

    deleted = client.delete(f"/api/questions/{qid}", headers=headers)
    assert deleted.status_code == 200
    assert deleted.json()["deleted"] is True


def test_study_sm2_and_stats_overview(client: TestClient):
    token = client.post("/api/auth/guest").json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    queue = client.get("/api/study/queue", headers=headers, params={"mode": "due", "limit": 5})
    assert queue.status_code == 200
    items = queue.json()["items"]
    assert len(items) >= 1
    first_q = items[0]

    ans = client.post(
        "/api/study/answer",
        headers=headers,
        json={
            "question_id": first_q["id"],
            "quality": 5,
            "mode": "flashcard",
        },
    )
    assert ans.status_code == 200
    ans_data = ans.json()
    assert ans_data["is_correct"] is True
    assert ans_data["xp_earned"] == 30
    assert ans_data["interval_days"] >= 1

    sess = client.post(
        "/api/study/sessions",
        headers=headers,
        json={
            "mode": "flashcard",
            "category": first_q["category"],
            "total_questions": 1,
            "correct_count": 1,
            "xp_earned": 30,
            "duration_seconds": 45,
        },
    )
    assert sess.status_code == 201

    history = client.get("/api/study/history", headers=headers)
    assert history.status_code == 200
    assert len(history.json()["items"]) >= 1

    stats = client.get("/api/stats/overview", headers=headers)
    assert stats.status_code == 200
    overview = stats.json()
    assert len(overview["weekly_activity"]) == 7
    assert len(overview["schedule_days"]) == 5
    assert overview["total_questions"] >= 15
