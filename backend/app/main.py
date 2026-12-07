"""FastAPI entry point for Learning Lab backend + built web SPA serving."""

from __future__ import annotations

import json
from contextlib import asynccontextmanager
from pathlib import Path
from urllib.parse import unquote

from fastapi import FastAPI, Request
from fastapi.encoders import jsonable_encoder
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse, Response
from fastapi.staticfiles import StaticFiles
from starlette.exceptions import HTTPException as StarletteHTTPException

from . import config
from .database import db_session, init_db
from .rate_limit import InMemoryRateLimiter
from .routers import analyze, auth, packs, stats, study, vault
from .seed import seed_demo_data
from .validation_messages import localize


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Initialize SQLite schema and seed starter data on startup."""
    init_db()
    with db_session() as conn:
        seed_demo_data(conn)
    yield


def create_app() -> FastAPI:
    """Build and configure the FastAPI application."""
    config.validate_config()

    app = FastAPI(
        title="Learning Lab API",
        description="Backend API for Learning Lab (Web, Android, and iOS)",
        version="1.0.0",
        lifespan=lifespan,
    )
    app.state.rate_limiter = InMemoryRateLimiter()

    @app.exception_handler(RequestValidationError)
    async def validation_error(_request: Request, exc: RequestValidationError) -> Response:
        # Same body as FastAPI's default 422 with Vietnamese `msg`, ASCII-escaped: the echoed input may hold lone surrogates,
        # which the default UTF-8 rendering cannot encode (it would turn the 422 into a 500).
        body = json.dumps({"detail": jsonable_encoder(localize(list(exc.errors())))}, ensure_ascii=True)
        return Response(body, status_code=422, media_type="application/json")

    app.add_middleware(
        CORSMiddleware,
        allow_origins=config.CORS_ORIGINS,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    app.include_router(auth.router)
    app.include_router(vault.router)
    app.include_router(analyze.router)
    app.include_router(study.router)
    app.include_router(stats.router)
    app.include_router(packs.router)

    @app.get("/api/health")
    def health() -> dict[str, str]:
        return {"status": "ok", "service": "learning-lab-api"}

    # Serve built Vite web frontend when present so a single command launches API + Web UI
    if config.WEB_DIST_DIR.exists():
        dist_root = config.WEB_DIST_DIR.resolve()
        assets_dir = dist_root / "assets"
        has_assets_mount = assets_dir.exists() and assets_dir.resolve().is_relative_to(dist_root)
        if has_assets_mount:
            app.mount("/assets", StaticFiles(directory=str(assets_dir)), name="web-assets")

        @app.exception_handler(404)
        async def serve_spa_or_404(request: Request, exc: StarletteHTTPException):
            path = request.url.path
            if path == "/api" or path.startswith("/api/"):
                detail = exc.detail if isinstance(exc, StarletteHTTPException) else "Not Found"
                return JSONResponse(status_code=404, content={"detail": detail})

            if has_assets_mount and (path == "/assets" or path.startswith("/assets/")):
                return JSONResponse(status_code=404, content={"detail": "Not Found"})

            if request.method not in ("GET", "HEAD"):
                return JSONResponse(status_code=404, content={"detail": "Not Found"})

            full_path = path[1:] if path.startswith("/") else path
            decoded_path = unquote(full_path)
            if (
                "\x00" in full_path
                or "\x00" in decoded_path
                or "\\" in decoded_path
                or ".." in Path(decoded_path).parts
            ):
                return JSONResponse(status_code=404, content={"detail": "Not Found"})

            try:
                candidate = (dist_root / full_path).resolve()
            except (OSError, ValueError):
                return JSONResponse(status_code=404, content={"detail": "Not Found"})

            if not candidate.is_relative_to(dist_root):
                return JSONResponse(status_code=404, content={"detail": "Not Found"})

            if full_path and candidate.is_file():
                return FileResponse(str(candidate))

            try:
                index_file = (dist_root / "index.html").resolve()
            except (OSError, ValueError):
                return JSONResponse(status_code=404, content={"detail": "Not Found"})
            if not index_file.is_relative_to(dist_root) or not index_file.is_file():
                return JSONResponse(status_code=404, content={"detail": "Not Found"})
            return FileResponse(str(index_file))

    return app


app = create_app()
