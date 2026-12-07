"""The SPA fallback must serve only files inside web/dist (no path traversal) and never answer unknown /api/* routes."""

from __future__ import annotations

import asyncio
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

SECRET = "TOP-SECRET-JWT-KEY"


@pytest.fixture()
def client(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    dist = tmp_path / "srv" / "web" / "dist"
    (dist / "assets").mkdir(parents=True)
    (dist / "index.html").write_text("<!doctype html><title>SPA</title>", encoding="utf-8")
    (dist / "privacy.html").write_text("<h1>privacy</h1>", encoding="utf-8")
    (dist / "assets" / "app.js").write_text("console.log('app')", encoding="utf-8")
    # Stand-ins for /etc/learning-lab/api.env and backend source next to the build output.
    (tmp_path / "srv" / "api.env").write_text(f"LEARNING_LAB_JWT_SECRET={SECRET}", encoding="utf-8")
    (dist / "leak.txt").symlink_to(tmp_path / "srv" / "api.env")
    (dist / "assets" / "leak.js").symlink_to(tmp_path / "srv" / "api.env")

    db_file = tmp_path / "spa.db"
    monkeypatch.setenv("LEARNING_LAB_DB_PATH", str(db_file))

    from app import config
    from app.main import create_app

    monkeypatch.setattr(config, "DB_PATH", db_file)
    monkeypatch.setattr(config, "ENV", "development")
    monkeypatch.setattr(config, "JWT_SECRET", config.DEFAULT_JWT_SECRET)
    monkeypatch.setattr(config, "CORS_ORIGINS", ["*"])
    monkeypatch.setattr(config, "WEB_DIST_DIR", dist)

    with TestClient(create_app()) as test_client:
        yield test_client


@pytest.mark.parametrize(
    "path",
    [
        "/..%2f..%2fapi.env",
        "/..%5c..%5capi.env",
        "/assets%2f..%2f..%2f..%2fapi.env",
        "/assets/..%2f..%2fapi.env",
        "/privacy.html%2f..%2f..%2f..%2fapi.env",
        "/..%2f..%2fbackend%2fapp%2fconfig.py",
        "/leak.txt",
        "/assets/leak.js",
        "/assets/nonexistent.js",
        "/index.html%00",
    ],
)
def test_fallback_never_serves_files_outside_dist(client: TestClient, path: str):
    res = client.get(path)
    assert SECRET not in res.text
    assert res.status_code == 404


@pytest.mark.parametrize(
    "path",
    [
        "/../../.env",
        "/assets/../../backend/app/config.py",
    ],
)
def test_normalized_dot_segments_never_leak_outside_dist(client: TestClient, path: str):
    res = client.get(path)
    assert SECRET not in res.text
    assert "validate_config" not in res.text
    assert res.status_code in (200, 404)
    if res.status_code == 200:
        assert "<title>SPA</title>" in res.text


def test_fallback_serves_files_inside_dist(client: TestClient):
    res_privacy = client.get("/privacy.html")
    assert res_privacy.status_code == 200
    assert res_privacy.text == "<h1>privacy</h1>"

    res_asset = client.get("/assets/app.js")
    assert res_asset.status_code == 200
    assert res_asset.text == "console.log('app')"


def test_client_routes_get_index_html(client: TestClient):
    for path in ("/", "/learn", "/vault", "/study/session/3"):
        res = client.get(path)
        assert res.status_code == 200
        assert "<title>SPA</title>" in res.text


@pytest.mark.parametrize(
    "path",
    ["/api", "/api/", "/api/does-not-exist", "/api/auth/nope", "/api/nonexistent", "/api/auth/unknown"],
)
def test_unknown_api_routes_are_json_404(client: TestClient, path: str):
    res = client.get(path)
    assert res.status_code == 404
    assert res.headers["content-type"].startswith("application/json")
    assert res.json() == {"detail": "Not Found"}


@pytest.mark.parametrize("method", ["POST", "PUT", "PATCH", "DELETE"])
def test_unknown_api_non_get_returns_json_404(client: TestClient, method: str):
    res = client.request(method, "/api/nonexistent")
    assert res.status_code == 404
    assert res.headers["content-type"].startswith("application/json")
    assert res.json() == {"detail": "Not Found"}
    assert "<title>SPA</title>" not in res.text


def test_real_api_routes_still_work(client: TestClient):
    assert client.get("/api/health").json()["status"] == "ok"
    assert client.post("/api/health").status_code == 405


@pytest.mark.parametrize(
    "raw_path",
    [
        "/../../.env",
        "/../../api.env",
        "/assets/../../backend/app/config.py",
        "/assets/../../api.env",
        "//etc/passwd",
        "/api/nonexistent",
    ],
)
def test_raw_unnormalized_asgi_paths_return_404(client: TestClient, raw_path: str):
    """Bypass httpx URL normalization to verify the ASGI app itself rejects raw dot-segments."""
    app = client.app

    async def _call():
        scope = {
            "type": "http",
            "asgi": {"version": "3.0"},
            "http_version": "1.1",
            "method": "GET",
            "scheme": "http",
            "path": raw_path,
            "raw_path": raw_path.encode("ascii"),
            "query_string": b"",
            "headers": [],
            "client": ("127.0.0.1", 12345),
            "server": ("testserver", 80),
        }
        messages = []
        sent_request = False

        async def receive():
            nonlocal sent_request
            if not sent_request:
                sent_request = True
                return {"type": "http.request", "body": b"", "more_body": False}
            await asyncio.sleep(3600)
            return {"type": "http.disconnect"}

        async def send(message):
            messages.append(message)

        await app(scope, receive, send)
        return messages

    messages = asyncio.run(_call())
    status = messages[0]["status"]
    body = b"".join(m.get("body", b"") for m in messages[1:]).decode("utf-8", errors="replace")
    assert status == 404
    assert SECRET not in body
    assert "<title>SPA</title>" not in body
