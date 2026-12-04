"""FastAPI entry point for Learning Lab backend + built web SPA serving."""

from __future__ import annotations

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from . import config
from .database import db_session, init_db
from .routers import analyze, auth, stats, study, vault
from .seed import seed_demo_data


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Initialize SQLite schema and seed starter data on startup."""
    init_db()
    with db_session() as conn:
        seed_demo_data(conn)
    yield


def create_app() -> FastAPI:
    """Build and configure the FastAPI application."""
    app = FastAPI(
        title="Learning Lab API",
        description="Backend API for Learning Lab (Web, Android, and iOS)",
        version="1.0.0",
        lifespan=lifespan,
    )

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

    @app.get("/api/health")
    def health() -> dict[str, str]:
        return {"status": "ok", "service": "learning-lab-api"}

    # Serve built Vite web frontend when present so a single command launches API + Web UI
    if config.WEB_DIST_DIR.exists():
        assets_dir = config.WEB_DIST_DIR / "assets"
        if assets_dir.exists():
            app.mount("/assets", StaticFiles(directory=str(assets_dir)), name="web-assets")

        @app.get("/{full_path:path}", include_in_schema=False)
        def serve_spa(full_path: str):
            candidate = config.WEB_DIST_DIR / full_path
            if full_path and candidate.is_file():
                return FileResponse(str(candidate))
            return FileResponse(str(config.WEB_DIST_DIR / "index.html"))

    return app


app = create_app()
