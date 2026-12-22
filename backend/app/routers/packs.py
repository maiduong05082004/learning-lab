"""Question pack library: list the built-in packs and add a pack's cards to the user's Vault."""

from __future__ import annotations

import sqlite3
from typing import Annotated, Any

from fastapi import APIRouter, Depends, HTTPException, Path, status

from ..auth import get_current_user
from ..database import get_db
from ..gamification import evaluate_and_unlock_badges
from ..packs import PACK_ID_PATTERN, PACKS, ContentPack, card_fields
from ..schemas import QuestionCreate
from .vault import _insert_question

router = APIRouter(prefix="/api/packs", tags=["packs"])

PackId = Annotated[str, Path(pattern=PACK_ID_PATTERN)]


def owned_questions(db: sqlite3.Connection, user_id: int) -> set[str]:
    """Question texts already in the user's Vault; a pack card counts as installed when its text is there."""
    rows = db.execute("SELECT question FROM questions WHERE user_id = ?", (user_id,)).fetchall()
    return {row["question"] for row in rows}


def reviewed_questions(db: sqlite3.Connection, user_id: int) -> set[str]:
    rows = db.execute("SELECT question FROM questions WHERE user_id = ? AND times_reviewed > 0", (user_id,)).fetchall()
    return {row["question"] for row in rows}


def summarize(pack: ContentPack, owned: set[str], reviewed: set[str] | None = None) -> dict[str, Any]:
    result = {
        "id": pack.id,
        "title": pack.title,
        "description": pack.description,
        "category": pack.category,
        "question_count": len(pack.questions),
        "installed_count": sum(1 for q in pack.questions if q.question in owned),
    }
    if pack.study_plan:
        reviewed = reviewed or set()
        result["study_plan"] = [
            {
                **day.model_dump(),
                "question_count": sum(q.topic_tag.startswith(day.day + " · ") for q in pack.questions),
                "reviewed_count": sum(q.topic_tag.startswith(day.day + " · ") and q.question in reviewed for q in pack.questions),
            }
            for day in pack.study_plan
        ]
    if pack.references:
        result["references"] = [ref.model_dump() for ref in pack.references]
    return result


@router.get("")
def list_packs(
    user: dict[str, Any] = Depends(get_current_user),
    db: sqlite3.Connection = Depends(get_db),
) -> dict[str, Any]:
    """All built-in packs with how many of each pack's cards the user already has."""
    owned = owned_questions(db, user["id"])
    reviewed = reviewed_questions(db, user["id"])
    return {"items": [summarize(pack, owned, reviewed) for pack in PACKS.values()]}


@router.post("/{pack_id}/install")
def install_pack(
    pack_id: PackId,
    user: dict[str, Any] = Depends(get_current_user),
    db: sqlite3.Connection = Depends(get_db),
) -> dict[str, Any]:
    """Add the pack's missing cards to the Vault. Installing again adds nothing."""
    pack = PACKS.get(pack_id)
    if pack is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Không tìm thấy gói câu hỏi")

    # Take the write lock before reading what the user owns, so two installs at once (double tap)
    # run one after the other instead of both seeing the cards as missing and inserting them twice.
    if not db.in_transaction:
        db.execute("BEGIN IMMEDIATE")
    owned = owned_questions(db, user["id"])
    added = 0
    for question in pack.questions:
        if question.question in owned:
            continue
        _insert_question(db, user["id"], QuestionCreate(**card_fields(pack, question), source_type="seed"))
        owned.add(question.question)
        added += 1

    unlocked = evaluate_and_unlock_badges(db, user["id"]) if added else []
    return {"pack": summarize(pack, owned, reviewed_questions(db, user["id"])), "added": added, "unlocked_badges": unlocked}
