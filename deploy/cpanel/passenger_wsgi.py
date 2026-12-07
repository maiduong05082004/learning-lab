"""Passenger entry point for cPanel "Setup Python App" (CloudLinux): serves the FastAPI app at <domain>/api.

Passenger mounts the app at its app URI and strips that prefix (SCRIPT_NAME=/api, PATH_INFO=/health), while the
FastAPI routes include /api, so the prefix is put back before a request reaches the app. a2wsgi does not run ASGI
lifespan events, so the schema is created here at import (production never seeds demo data).
"""

import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from a2wsgi import ASGIMiddleware  # noqa: E402

from app.database import init_db  # noqa: E402
from app.main import app as asgi_app  # noqa: E402

init_db()
_asgi = ASGIMiddleware(asgi_app)


def application(environ, start_response):
    environ["PATH_INFO"] = environ.get("SCRIPT_NAME", "") + environ.get("PATH_INFO", "")
    environ["SCRIPT_NAME"] = ""
    return _asgi(environ, start_response)
