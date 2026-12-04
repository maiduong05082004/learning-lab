"""Application configuration for Learning Lab backend."""

from __future__ import annotations

import os
from pathlib import Path


BASE_DIR = Path(__file__).resolve().parent.parent
REPO_ROOT = BASE_DIR.parent

DB_PATH = Path(os.getenv("LEARNING_LAB_DB_PATH", str(BASE_DIR / "learning_lab.db")))
JWT_SECRET = os.getenv("LEARNING_LAB_JWT_SECRET", "learning-lab-dev-secret-2026-modern-craft")
TOKEN_TTL_SECONDS = int(os.getenv("LEARNING_LAB_TOKEN_TTL_SECONDS", str(60 * 60 * 24 * 30)))
CORS_ORIGINS = [
    origin.strip()
    for origin in os.getenv("LEARNING_LAB_CORS_ORIGINS", "*").split(",")
    if origin.strip()
]
WEB_DIST_DIR = REPO_ROOT / "web" / "dist"
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "").strip()
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY", "").strip()
