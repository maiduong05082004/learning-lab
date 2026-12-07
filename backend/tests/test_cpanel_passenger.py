"""deploy/cpanel/passenger_wsgi.py: the API answers at <domain>/api when Passenger mounts it at the app URI "api"."""

from __future__ import annotations

import importlib.util
import io
import json
import sys
from pathlib import Path
from wsgiref.util import setup_testing_defaults

import pytest

pytest.importorskip("a2wsgi")

ENTRY = Path(__file__).resolve().parents[2] / "deploy" / "cpanel" / "passenger_wsgi.py"


@pytest.fixture()
def application(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    db_file = tmp_path / "cpanel.db"
    monkeypatch.setenv("LEARNING_LAB_DB_PATH", str(db_file))
    from app import config

    monkeypatch.setattr(config, "DB_PATH", db_file)
    spec = importlib.util.spec_from_file_location("passenger_wsgi_under_test", ENTRY)
    module = importlib.util.module_from_spec(spec)
    monkeypatch.setitem(sys.modules, "passenger_wsgi_under_test", module)
    spec.loader.exec_module(module)
    assert db_file.exists(), "the schema must be created at import (a2wsgi runs no lifespan)"
    return module.application


def call(application, method: str, script_name: str, path_info: str, body: bytes = b""):
    environ: dict = {
        "REQUEST_METHOD": method,
        "SCRIPT_NAME": script_name,
        "PATH_INFO": path_info,
        "CONTENT_LENGTH": str(len(body)),
        "CONTENT_TYPE": "application/json",
        "wsgi.input": io.BytesIO(body),
        "REMOTE_ADDR": "198.51.100.7",
    }
    setup_testing_defaults(environ)
    captured: dict = {}

    def start_response(status, headers, exc_info=None):
        captured["status"] = int(status.split()[0])
        captured["headers"] = dict(headers)

    payload = b"".join(application(environ, start_response))
    return captured["status"], payload


def test_prefix_stripped_by_passenger_is_restored(application):
    status, payload = call(application, "GET", "/api", "/health")
    assert status == 200
    assert json.loads(payload)["status"] == "ok"


def test_full_path_without_script_name_also_works(application):
    status, payload = call(application, "GET", "", "/api/health")
    assert status == 200
    assert json.loads(payload)["status"] == "ok"


def test_guest_signup_reaches_the_database(application):
    status, payload = call(application, "POST", "/api", "/auth/guest")
    assert status == 200
    body = json.loads(payload)
    assert body["access_token"]
    assert body["user"]["is_guest"] is True


def test_unknown_api_route_is_json_404(application):
    status, payload = call(application, "GET", "/api", "/nope")
    assert status == 404
    assert json.loads(payload) == {"detail": "Not Found"}
