"""Data Analyzer endpoint for converting raw technical notes or PHP/Laravel code into flashcards."""

from __future__ import annotations

import json
import sqlite3
from datetime import datetime, timezone
from typing import Any

from fastapi import APIRouter, Depends

from ..analyzer import analyze_technical_content
from ..auth import get_current_user
from ..database import get_db
from ..rate_limit import rate_limit
from ..schemas import AnalyzeRequest

router = APIRouter(prefix="/api/analyze", tags=["analyze"])


@router.post("", dependencies=[Depends(rate_limit("analyze", limit=15, window_seconds=60))])
async def analyze_content(
    payload: AnalyzeRequest,
    user: dict[str, Any] = Depends(get_current_user),
    db: sqlite3.Connection = Depends(get_db),
) -> dict[str, Any]:
    """Analyze pasted PHP/Laravel/SOLID content and return preview flashcards."""
    provider = user["ai_provider"] if payload.provider == "auto" else payload.provider
    result = await analyze_technical_content(
        raw_text=payload.raw_text,
        max_questions=payload.max_questions,
        preferred_category=payload.preferred_category,
        provider=provider,
    )

    now_iso = datetime.now(timezone.utc).isoformat()
    db.execute(
        """
        INSERT INTO analysis_history (
            user_id, raw_input, detected_topics_json, generated_count, accuracy_score, provider_used, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?)
        """,
        (
            user["id"],
            payload.raw_text[:2000],
            json.dumps(result["detected_topics"], ensure_ascii=False),
            len(result["cards"]),
            result["accuracy_score"],
            result["provider_used"],
            now_iso,
        ),
    )

    total_generated = db.execute(
        "SELECT COALESCE(SUM(generated_count), 0) AS cnt FROM analysis_history WHERE user_id = ?",
        (user["id"],),
    ).fetchone()["cnt"]
    sources_count = db.execute(
        "SELECT COUNT(*) AS cnt FROM analysis_history WHERE user_id = ?",
        (user["id"],),
    ).fetchone()["cnt"]

    return {
        **result,
        "total_generated_all_time": total_generated,
        "total_sources_analyzed": sources_count,
    }


@router.get("/history")
def list_analysis_history(
    user: dict[str, Any] = Depends(get_current_user),
    db: sqlite3.Connection = Depends(get_db),
) -> dict[str, Any]:
    """Return recent Data Analyzer runs for the current user."""
    rows = db.execute(
        "SELECT * FROM analysis_history WHERE user_id = ? ORDER BY id DESC LIMIT 20",
        (user["id"],),
    ).fetchall()
    items = []
    for r in rows:
        items.append(
            {
                "id": r["id"],
                "excerpt": r["raw_input"][:160],
                "detected_topics": json.loads(r["detected_topics_json"]),
                "generated_count": r["generated_count"],
                "accuracy_score": r["accuracy_score"],
                "provider_used": r["provider_used"],
                "created_at": r["created_at"],
            }
        )
    return {"items": items}
