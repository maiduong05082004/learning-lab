"""Security, isolation, rate-limit, and router error-path tests for Phase P1."""

from __future__ import annotations

import base64
import hashlib
import hmac
import json
import time
from pathlib import Path

import pytest
from fastapi import HTTPException
from fastapi.testclient import TestClient


@pytest.fixture()
def client(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    db_file = tmp_path / "test_p1.db"
    monkeypatch.setenv("LEARNING_LAB_DB_PATH", str(db_file))

    from app import config
    from app.main import create_app

    monkeypatch.setattr(config, "DB_PATH", db_file)
    monkeypatch.setattr(config, "ENV", "development")
    monkeypatch.setattr(config, "JWT_SECRET", config.DEFAULT_JWT_SECRET)
    monkeypatch.setattr(config, "CORS_ORIGINS", ["*"])

    app = create_app()
    with TestClient(app) as test_client:
        yield test_client


def _sign_raw(header_b64: str, payload_b64: str, secret: str) -> str:
    signing_input = f"{header_b64}.{payload_b64}".encode("ascii")
    sig = hmac.new(secret.encode("utf-8"), signing_input, hashlib.sha256).digest()
    sig_b64 = base64.urlsafe_b64encode(sig).rstrip(b"=").decode("ascii")
    return f"{header_b64}.{payload_b64}.{sig_b64}"


def _b64(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode("ascii")


# ---------------------------------------------------------------------------
# 1. Production config validation
# ---------------------------------------------------------------------------


def test_production_rejects_empty_jwt_secret(monkeypatch: pytest.MonkeyPatch):
    from app import config
    from app.main import create_app

    monkeypatch.setattr(config, "ENV", "production")
    monkeypatch.setattr(config, "JWT_SECRET", "")
    monkeypatch.setattr(config, "CORS_ORIGINS", ["https://app.learninglab.dev"])

    with pytest.raises(RuntimeError, match="LEARNING_LAB_JWT_SECRET"):
        create_app()


def test_production_rejects_default_jwt_secret(monkeypatch: pytest.MonkeyPatch):
    from app import config
    from app.main import create_app

    monkeypatch.setattr(config, "ENV", "production")
    monkeypatch.setattr(config, "JWT_SECRET", config.DEFAULT_JWT_SECRET)
    monkeypatch.setattr(config, "CORS_ORIGINS", ["https://app.learninglab.dev"])

    with pytest.raises(RuntimeError, match="LEARNING_LAB_JWT_SECRET"):
        create_app()


def test_production_rejects_short_jwt_secret(monkeypatch: pytest.MonkeyPatch):
    from app import config
    from app.main import create_app

    monkeypatch.setattr(config, "ENV", "production")
    monkeypatch.setattr(config, "JWT_SECRET", "too-short-secret-31-chars-12345")
    monkeypatch.setattr(config, "CORS_ORIGINS", ["https://app.learninglab.dev"])

    with pytest.raises(RuntimeError, match="32"):
        create_app()


def test_production_rejects_wildcard_cors(monkeypatch: pytest.MonkeyPatch):
    from app import config
    from app.main import create_app

    monkeypatch.setattr(config, "ENV", "production")
    monkeypatch.setattr(config, "JWT_SECRET", "a-very-strong-production-secret-over-32-chars")
    monkeypatch.setattr(config, "CORS_ORIGINS", ["*"])

    with pytest.raises(RuntimeError, match="LEARNING_LAB_CORS_ORIGINS"):
        create_app()


def test_production_accepts_valid_config(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    from app import config
    from app.main import create_app

    monkeypatch.setattr(config, "DB_PATH", tmp_path / "prod.db")
    monkeypatch.setattr(config, "ENV", "production")
    monkeypatch.setattr(config, "JWT_SECRET", "a-very-strong-production-secret-over-32-chars")
    monkeypatch.setattr(config, "CORS_ORIGINS", ["https://app.learninglab.dev"])

    app = create_app()
    with TestClient(app) as tc:
        res = tc.get("/api/health")
        assert res.status_code == 200


def test_production_does_not_seed_demo_user(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    from app import config
    from app.auth import DEMO_USER_EMAIL
    from app.main import create_app

    monkeypatch.setattr(config, "DB_PATH", tmp_path / "prod_no_demo.db")
    monkeypatch.setattr(config, "ENV", "production")
    monkeypatch.setattr(config, "JWT_SECRET", "a-very-strong-production-secret-over-32-chars")
    monkeypatch.setattr(config, "CORS_ORIGINS", ["https://app.learninglab.dev"])

    app = create_app()
    with TestClient(app) as tc:
        login_res = tc.post(
            "/api/auth/login",
            json={"email": DEMO_USER_EMAIL, "password": "learninglab123"},
        )
        assert login_res.status_code == 401


def test_development_seeds_demo_user(client: TestClient):
    from app.auth import DEMO_USER_EMAIL

    login_res = client.post(
        "/api/auth/login",
        json={"email": DEMO_USER_EMAIL, "password": "learninglab123"},
    )
    assert login_res.status_code == 200


# ---------------------------------------------------------------------------
# 2. decode_access_token hardening (401, never 500)
# ---------------------------------------------------------------------------


@pytest.mark.parametrize("bad_token", ["a.bé.c", "a.b.cđ", "tökën", "a.b.c\u2603"])
def test_decode_token_rejects_non_ascii_with_401(client: TestClient, bad_token: str):
    from app.auth import decode_access_token

    with pytest.raises(HTTPException) as exc:
        decode_access_token(bad_token)
    assert exc.value.status_code == 401

    res = client.get("/api/auth/me", headers=[(b"authorization", f"Bearer {bad_token}".encode("utf-8"))])
    assert res.status_code == 401


@pytest.mark.parametrize("bad_token", ["", "nodots", "one.dot", "a..c", "a.b.c.d"])
def test_decode_token_rejects_malformed_segments(client: TestClient, bad_token: str):
    from app.auth import decode_access_token

    with pytest.raises(HTTPException) as exc:
        decode_access_token(bad_token)
    assert exc.value.status_code == 401

    if bad_token:
        res = client.get("/api/auth/me", headers={"Authorization": f"Bearer {bad_token}"})
        assert res.status_code == 401


def test_decode_token_rejects_corrupt_base64_and_json_even_if_signed():
    from app import config
    from app.auth import decode_access_token

    header = _b64(b'{"alg":"HS256","typ":"JWT"}')
    for bad_payload in ["!!!", _b64(b"{not-json"), _b64(b"[1,2,3]"), _b64(b"\xff\xfe")]:
        token = _sign_raw(header, bad_payload, config.JWT_SECRET)
        with pytest.raises(HTTPException) as exc:
            decode_access_token(token)
        assert exc.value.status_code == 401


def test_decode_token_rejects_missing_or_invalid_sub(client: TestClient):
    from app import config
    from app.auth import decode_access_token

    header = _b64(b'{"alg":"HS256","typ":"JWT"}')
    future = int(time.time()) + 3600
    bad_payloads = [
        {"exp": future},
        {"sub": "", "exp": future},
        {"sub": "not-a-number", "exp": future},
        {"sub": "1_0", "exp": future},
        {"sub": "١", "exp": future},
        {"sub": True, "exp": future},
        {"sub": 0, "exp": future},
        {"sub": 1 << 64, "exp": future},
    ]
    for payload in bad_payloads:
        token = _sign_raw(header, _b64(json.dumps(payload).encode("utf-8")), config.JWT_SECRET)
        with pytest.raises(HTTPException) as exc:
            decode_access_token(token)
        assert exc.value.status_code == 401

        res = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
        assert res.status_code == 401


def test_decode_token_rejects_missing_or_non_numeric_exp(client: TestClient):
    from app import config
    from app.auth import decode_access_token

    header = _b64(b'{"alg":"HS256","typ":"JWT"}')
    bad_payloads = [
        {"sub": "1"},
        {"sub": "1", "exp": "not-a-number"},
        {"sub": "1", "exp": None},
        {"sub": "1", "exp": True},
        {"sub": "1", "exp": int(time.time()) - 10},
    ]
    for payload in bad_payloads:
        token = _sign_raw(header, _b64(json.dumps(payload).encode("utf-8")), config.JWT_SECRET)
        with pytest.raises(HTTPException) as exc:
            decode_access_token(token)
        assert exc.value.status_code == 401

        res = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
        assert res.status_code == 401


# ---------------------------------------------------------------------------
# 3. Guest isolation
# ---------------------------------------------------------------------------


def test_guest_creates_isolated_accounts_with_starter_questions(client: TestClient):
    g1 = client.post("/api/auth/guest").json()
    g2 = client.post("/api/auth/guest").json()

    assert g1["user"]["id"] != g2["user"]["id"]
    assert g1["user"]["email"] != g2["user"]["email"]
    assert g1["user"]["vault_count"] >= 15
    assert g2["user"]["vault_count"] >= 15

    h1 = {"Authorization": f"Bearer {g1['access_token']}"}
    h2 = {"Authorization": f"Bearer {g2['access_token']}"}

    # Guest 1 creates a unique question and runs analyzer
    created = client.post(
        "/api/questions",
        headers=h1,
        json={
            "category": "PHP Basics",
            "topic_tag": "GuestIsolation",
            "question": "Guest1 secret question?",
            "answer": "Guest1 secret answer",
        },
    )
    assert created.status_code == 201
    q1_id = created.json()["question"]["id"]

    analyze_res = client.post(
        "/api/analyze",
        headers=h1,
        json={"raw_text": "Guest1 private Laravel Service Container note for testing isolation."},
    )
    assert analyze_res.status_code == 200

    # Guest 2 must NOT see Guest 1's question or analysis history, nor modify/delete it
    g2_questions = client.get("/api/questions", headers=h2, params={"search": "Guest1 secret"}).json()
    assert g2_questions["total"] == 0

    g2_history = client.get("/api/analyze/history", headers=h2).json()
    assert len(g2_history["items"]) == 0

    assert client.patch(f"/api/questions/{q1_id}", headers=h2, json={"difficulty": "advanced"}).status_code == 404
    assert client.delete(f"/api/questions/{q1_id}", headers=h2).status_code == 404


# ---------------------------------------------------------------------------
# 4. IP Rate limiting
# ---------------------------------------------------------------------------


def test_rate_limit_login_returns_429(client: TestClient):
    for _ in range(10):
        res = client.post("/api/auth/login", json={"email": "nobody@example.com", "password": "wrong"})
        assert res.status_code == 401

    limited = client.post("/api/auth/login", json={"email": "nobody@example.com", "password": "wrong"})
    assert limited.status_code == 429
    assert "Retry-After" in limited.headers


def test_rate_limit_register_returns_429(client: TestClient):
    for idx in range(5):
        res = client.post(
            "/api/auth/register",
            json={"email": f"u{idx}@example.com", "username": f"User{idx}", "password": "password123"},
        )
        assert res.status_code == 201

    limited = client.post(
        "/api/auth/register",
        json={"email": "u99@example.com", "username": "User99", "password": "password123"},
    )
    assert limited.status_code == 429


def test_rate_limit_guest_returns_429(client: TestClient):
    for _ in range(10):
        res = client.post("/api/auth/guest")
        assert res.status_code == 200

    limited = client.post("/api/auth/guest")
    assert limited.status_code == 429


def test_rate_limit_analyze_returns_429(client: TestClient):
    token = client.post("/api/auth/guest").json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    for _ in range(15):
        res = client.post(
            "/api/analyze",
            headers=headers,
            json={"raw_text": "SOLID Single Responsibility Principle in Laravel services."},
        )
        assert res.status_code == 200

    limited = client.post(
        "/api/analyze",
        headers=headers,
        json={"raw_text": "SOLID Single Responsibility Principle in Laravel services."},
    )
    assert limited.status_code == 429


def test_rate_limiter_isolates_by_ip():
    from app.rate_limit import InMemoryRateLimiter

    limiter = InMemoryRateLimiter()
    assert limiter.check("login:1.1.1.1", limit=2, window_seconds=60) is None
    assert limiter.check("login:1.1.1.1", limit=2, window_seconds=60) is None
    assert limiter.check("login:1.1.1.1", limit=2, window_seconds=60) is not None
    assert limiter.check("login:2.2.2.2", limit=2, window_seconds=60) is None


# ---------------------------------------------------------------------------
# 5. Router error paths across all 5 routers
# ---------------------------------------------------------------------------


def test_auth_router_error_paths(client: TestClient):
    assert client.get("/api/auth/me").status_code == 401

    payload = {"email": "dup@example.com", "username": "DupUser", "password": "password123"}
    assert client.post("/api/auth/register", json=payload).status_code == 201
    assert client.post("/api/auth/register", json=payload).status_code == 409

    token = client.post("/api/auth/login", json={"email": "dup@example.com", "password": "password123"}).json()[
        "access_token"
    ]
    bad_patch = client.patch("/api/auth/me", headers={"Authorization": f"Bearer {token}"}, json={"daily_goal": 0})
    assert bad_patch.status_code == 422


def test_vault_router_error_paths(client: TestClient):
    assert client.get("/api/questions").status_code == 401

    token = client.post("/api/auth/guest").json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    assert client.patch("/api/questions/999999", headers=headers, json={"difficulty": "advanced"}).status_code == 404
    assert client.delete("/api/questions/999999", headers=headers).status_code == 404
    assert client.post("/api/questions", headers=headers, json={"category": "A", "question": "?", "answer": "x"}).status_code == 422


def test_analyze_router_error_paths(client: TestClient):
    assert client.post("/api/analyze", json={"raw_text": "Some valid length text here"}).status_code == 401

    token = client.post("/api/auth/guest").json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}
    assert client.post("/api/analyze", headers=headers, json={"raw_text": "short"}).status_code == 422


def test_study_router_error_paths(client: TestClient):
    assert client.get("/api/study/queue").status_code == 401

    token = client.post("/api/auth/guest").json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    assert (
        client.post("/api/study/answer", headers=headers, json={"question_id": 999999, "quality": 4}).status_code
        == 404
    )
    assert (
        client.post("/api/study/answer", headers=headers, json={"question_id": 1, "quality": 9}).status_code
        == 422
    )


def test_stats_router_error_paths(client: TestClient):
    assert client.get("/api/stats/overview").status_code == 401
