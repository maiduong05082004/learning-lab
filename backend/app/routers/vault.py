"""Knowledge Vault CRUD and due-queue endpoints."""

from __future__ import annotations

import json
import sqlite3
from datetime import datetime, timezone
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Query, status

from ..auth import get_current_user
from ..database import get_db
from ..gamification import evaluate_and_unlock_badges
from ..schemas import BulkSaveRequest, QuestionCreate, QuestionUpdate

router = APIRouter(prefix="/api/questions", tags=["vault"])


def serialize_question(row: sqlite3.Row | dict[str, Any]) -> dict[str, Any]:
    """Convert a SQLite question row into API response shape."""
    item = dict(row)
    try:
        options = json.loads(item.get("options_json") or "[]")
    except (TypeError, ValueError):
        options = []
    if not options:
        options = [
            item["answer"][:140],
            "Không liên quan đến kiến trúc hoặc luồng xử lý hiện tại",
            "Chỉ áp dụng trên môi trường HTML tĩnh",
            "Bỏ qua kiểm thử và kiểm soát lỗi",
        ]
    return {
        "id": item["id"],
        "category": item["category"],
        "topic_tag": item["topic_tag"],
        "question": item["question"],
        "hint": item["hint"],
        "answer": item["answer"],
        "code_snippet": item["code_snippet"],
        "options": options,
        "correct_index": item["correct_index"],
        "difficulty": item["difficulty"],
        "source_type": item["source_type"],
        "source_excerpt": item["source_excerpt"],
        "is_mastered": bool(item["is_mastered"]),
        "times_reviewed": item["times_reviewed"],
        "times_correct": item["times_correct"],
        "repetitions": item["repetitions"],
        "interval_days": item["interval_days"],
        "ease_factor": item["ease_factor"],
        "next_review_at": item["next_review_at"],
        "created_at": item["created_at"],
        "updated_at": item["updated_at"],
    }


def _insert_question(conn: sqlite3.Connection, user_id: int, q: QuestionCreate) -> sqlite3.Row:
    now_iso = datetime.now(timezone.utc).isoformat()
    options = q.options if len(q.options) >= 2 else [
        q.answer[:140],
        "Giải pháp không tách trách nhiệm và phụ thuộc cứng",
        "Chỉ dùng được cho HTML tĩnh không có backend",
        "Không cần quan tâm bảo mật hay kiểm thử",
    ]
    correct_idx = min(q.correct_index, len(options) - 1)
    cur = conn.execute(
        """
        INSERT INTO questions (
            user_id, category, topic_tag, question, hint, answer, code_snippet,
            options_json, correct_index, difficulty, source_type, source_excerpt,
            next_review_at, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            user_id,
            q.category.strip(),
            q.topic_tag.strip(),
            q.question.strip(),
            q.hint.strip(),
            q.answer.strip(),
            q.code_snippet.strip(),
            json.dumps(options, ensure_ascii=False),
            correct_idx,
            q.difficulty,
            q.source_type,
            q.source_excerpt.strip(),
            now_iso,
            now_iso,
            now_iso,
        ),
    )
    return conn.execute("SELECT * FROM questions WHERE id = ?", (cur.lastrowid,)).fetchone()


@router.get("")
def list_questions(
    category: str | None = Query(default=None),
    search: str | None = Query(default=None),
    due_only: bool = Query(default=False),
    user: dict[str, Any] = Depends(get_current_user),
    db: sqlite3.Connection = Depends(get_db),
) -> dict[str, Any]:
    """List questions in the user's Knowledge Vault with optional filtering."""
    clauses = ["user_id = ?"]
    params: list[Any] = [user["id"]]

    if category and category.lower() != "all":
        clauses.append("category = ?")
        params.append(category)

    if search and search.strip():
        like = f"%{search.strip()}%"
        clauses.append("(question LIKE ? OR answer LIKE ? OR topic_tag LIKE ? OR category LIKE ?)")
        params.extend([like, like, like, like])

    if due_only:
        clauses.append("next_review_at <= ?")
        params.append(datetime.now(timezone.utc).isoformat())

    rows = db.execute(
        f"SELECT * FROM questions WHERE {' AND '.join(clauses)} ORDER BY id DESC",
        params,
    ).fetchall()

    categories = [
        r["category"]
        for r in db.execute(
            "SELECT DISTINCT category FROM questions WHERE user_id = ? ORDER BY category",
            (user["id"],),
        ).fetchall()
    ]
    return {
        "items": [serialize_question(r) for r in rows],
        "total": len(rows),
        "categories": categories,
    }


@router.post("", status_code=status.HTTP_201_CREATED)
def create_question(
    payload: QuestionCreate,
    user: dict[str, Any] = Depends(get_current_user),
    db: sqlite3.Connection = Depends(get_db),
) -> dict[str, Any]:
    """Add a single flashcard/question to My Knowledge Vault."""
    row = _insert_question(db, user["id"], payload)
    unlocked = evaluate_and_unlock_badges(db, user["id"])
    return {"question": serialize_question(row), "unlocked_badges": unlocked}


@router.post("/bulk", status_code=status.HTTP_201_CREATED)
def bulk_save_questions(
    payload: BulkSaveRequest,
    user: dict[str, Any] = Depends(get_current_user),
    db: sqlite3.Connection = Depends(get_db),
) -> dict[str, Any]:
    """Save multiple analyzer-generated cards into My Knowledge Vault."""
    saved = [serialize_question(_insert_question(db, user["id"], item)) for item in payload.questions]
    unlocked = evaluate_and_unlock_badges(db, user["id"])
    return {"saved": saved, "count": len(saved), "unlocked_badges": unlocked}


@router.patch("/{question_id}")
def update_question(
    question_id: int,
    payload: QuestionUpdate,
    user: dict[str, Any] = Depends(get_current_user),
    db: sqlite3.Connection = Depends(get_db),
) -> dict[str, Any]:
    """Edit an existing question in the user's vault."""
    row = db.execute(
        "SELECT * FROM questions WHERE id = ? AND user_id = ?", (question_id, user["id"])
    ).fetchone()
    if not row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Không tìm thấy câu hỏi")

    updates: list[str] = ["updated_at = ?"]
    values: list[Any] = [datetime.now(timezone.utc).isoformat()]

    for field in ("category", "topic_tag", "question", "hint", "answer", "code_snippet", "difficulty"):
        val = getattr(payload, field)
        if val is not None:
            updates.append(f"{field} = ?")
            values.append(val.strip() if isinstance(val, str) else val)

    if payload.options is not None:
        updates.append("options_json = ?")
        values.append(json.dumps(payload.options, ensure_ascii=False))
    if payload.correct_index is not None:
        updates.append("correct_index = ?")
        values.append(payload.correct_index)

    values.extend([question_id, user["id"]])
    db.execute(f"UPDATE questions SET {', '.join(updates)} WHERE id = ? AND user_id = ?", values)
    updated = db.execute("SELECT * FROM questions WHERE id = ?", (question_id,)).fetchone()
    return serialize_question(updated)


@router.delete("/{question_id}")
def delete_question(
    question_id: int,
    user: dict[str, Any] = Depends(get_current_user),
    db: sqlite3.Connection = Depends(get_db),
) -> dict[str, Any]:
    """Delete a question from the user's vault."""
    cur = db.execute(
        "DELETE FROM questions WHERE id = ? AND user_id = ?", (question_id, user["id"])
    )
    if cur.rowcount == 0:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Không tìm thấy câu hỏi")
    return {"deleted": True, "id": question_id}
