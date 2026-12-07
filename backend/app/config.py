"""Application configuration for Learning Lab backend."""

from __future__ import annotations

import os
from pathlib import Path


BASE_DIR = Path(__file__).resolve().parent.parent
REPO_ROOT = BASE_DIR.parent

DEFAULT_JWT_SECRET = "learning-lab-dev-secret-2026-modern-craft"
ENV = os.getenv("LEARNING_LAB_ENV", "development").strip().lower()
DB_PATH = Path(os.getenv("LEARNING_LAB_DB_PATH", str(BASE_DIR / "learning_lab.db")))
JWT_SECRET = os.getenv("LEARNING_LAB_JWT_SECRET", DEFAULT_JWT_SECRET)
TOKEN_TTL_SECONDS = int(os.getenv("LEARNING_LAB_TOKEN_TTL_SECONDS", str(60 * 60 * 24 * 30)))
CORS_ORIGINS = [
    origin.strip()
    for origin in os.getenv("LEARNING_LAB_CORS_ORIGINS", "*").split(",")
    if origin.strip()
]
WEB_DIST_DIR = REPO_ROOT / "web" / "dist"
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "").strip()
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY", "").strip()


def validate_config() -> None:
    """Reject insecure configuration when running in production mode."""
    if ENV != "production":
        return

    secret = (JWT_SECRET or "").strip()
    if not secret or secret == DEFAULT_JWT_SECRET or len(secret) < 32:
        raise RuntimeError(
            "Invalid production configuration: LEARNING_LAB_JWT_SECRET must be set to a "
            "non-default secret of at least 32 characters when LEARNING_LAB_ENV=production."
        )

    if "*" in CORS_ORIGINS:
        raise RuntimeError(
            "Invalid production configuration: LEARNING_LAB_CORS_ORIGINS cannot contain '*' "
            "when LEARNING_LAB_ENV=production."
        )
