"""P10 small backlog: Vietnamese 422 messages, /register race, blank upgrade title."""

from __future__ import annotations

import sqlite3
from pathlib import Path

import pytest
from fastapi.testclient import TestClient


@pytest.fixture()
def env(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    db_file = tmp_path / "p10.db"
    monkeypatch.setenv("LEARNING_LAB_DB_PATH", str(db_file))

    from app import config
    from app.main import create_app

    monkeypatch.setattr(config, "DB_PATH", db_file)
    with TestClient(create_app(), raise_server_exceptions=False) as client:
        yield client, db_file


def first_msg(res) -> str:
    assert res.status_code == 422
    body = res.json()
    assert {"type", "loc", "msg"} <= set(body["detail"][0])  # FastAPI's shape is kept
    return body["detail"][0]["msg"]


def guest_headers(client: TestClient) -> dict[str, str]:
    return {"Authorization": f"Bearer {client.post('/api/auth/guest').json()['access_token']}"}


@pytest.mark.parametrize(
    "payload, expected",
    [
        ({"email": "a@b.co", "username": "Lan", "password": "123"}, "Mật khẩu: cần ít nhất 6 ký tự"),
        ({"username": "Lan", "password": "secret123"}, "Email: bắt buộc nhập"),
        ({"email": "a@b.co", "username": "L", "password": "secret123"}, "Tên: cần ít nhất 2 ký tự"),
        ({"email": "a@b.co", "username": "Lan", "password": "x" * 129}, "Mật khẩu: tối đa 128 ký tự"),
    ],
)
def test_register_errors_are_vietnamese(env, payload: dict, expected: str):
    client, _ = env
    assert first_msg(client.post("/api/auth/register", json=payload)) == expected


def test_profile_errors_are_vietnamese(env):
    client, _ = env
    h = guest_headers(client)
    assert first_msg(client.patch("/api/auth/me", headers=h, json={"daily_goal": 0})) == "Mục tiêu mỗi ngày: phải lớn hơn hoặc bằng 1"
    assert first_msg(client.patch("/api/auth/me", headers=h, json={"reminder_time": "25:00"})) == "Giờ nhắc: sai định dạng"
    assert first_msg(client.patch("/api/auth/me", headers=h, json={"ai_provider": "skynet"})) == "Bộ phân tích AI: giá trị không hợp lệ"


def test_own_validator_message_has_no_english_prefix(env):
    client, _ = env
    res = client.post("/api/auth/login", headers={"Content-Type": "application/json"}, content='{"email":"a@b.co","password":"x\\ud800"}')
    assert first_msg(res) == "Văn bản chứa ký tự không hợp lệ"


def test_invalid_json_is_vietnamese(env):
    client, _ = env
    res = client.post("/api/auth/login", headers={"Content-Type": "application/json"}, content="{not json")
    assert first_msg(res) == "Dữ liệu gửi lên không phải JSON hợp lệ"


def test_register_race_for_one_email_is_409_not_500(env, monkeypatch: pytest.MonkeyPatch):
    """Another request registers the same email after our existence check but before our INSERT."""
    client, db = env
    from app.routers import auth as auth_router

    real_hash = auth_router.hash_password

    def hash_while_someone_else_registers(password: str) -> str:
        with sqlite3.connect(db) as other:
            other.execute(
                "INSERT INTO users (email, username, title, password_hash, created_at) VALUES ('race@example.com', 'Other', 't', 'h', '2026-01-01T00:00:00+00:00')"
            )
        return real_hash(password)

    monkeypatch.setattr(auth_router, "hash_password", hash_while_someone_else_registers)
    res = client.post("/api/auth/register", json={"email": "race@example.com", "username": "Lan", "password": "secret123"})
    assert res.status_code == 409
    assert res.json()["detail"] == "Email đã được đăng ký"


@pytest.mark.parametrize("blank", ["", "   "])
def test_blank_upgrade_title_keeps_current_title(env, blank: str):
    client, _ = env
    res = client.post("/api/auth/guest").json()
    h = {"Authorization": f"Bearer {res['access_token']}"}
    up = client.post("/api/auth/upgrade", headers=h, json={"email": f"t{len(blank)}@example.com", "username": "Lan", "password": "secret123", "title": blank})
    assert up.status_code == 200
    assert up.json()["user"]["title"] == res["user"]["title"]


def test_list_item_errors_name_the_item(env):
    client, _ = env
    h = guest_headers(client)
    good = {"category": "PHP Basics", "question": "What is PHP?", "answer": "A language"}
    bad = {**good, "category": "P"}
    res = client.post("/api/questions/bulk", headers=h, json={"questions": [good, bad]})
    assert first_msg(res) == "Câu hỏi #2 · Danh mục: cần ít nhất 2 ký tự"
    res = client.patch("/api/auth/me", headers=h, json={"preferred_topics": ["PHP", 5]})
    assert first_msg(res) == "Chủ đề #2: phải là chuỗi ký tự"


def test_query_parameter_errors_use_labels(env):
    client, _ = env
    h = guest_headers(client)
    assert first_msg(client.get("/api/questions?due_only=maybe", headers=h)) == "Chỉ thẻ đến hạn: phải là đúng/sai"
