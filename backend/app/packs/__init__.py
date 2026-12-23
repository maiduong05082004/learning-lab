"""Built-in question packs: one JSON file per pack in this folder, validated when the app starts.

The starter cards that new accounts receive are the pack questions marked with ``starter_order``,
so the starter set and the packs never drift apart.
"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

PACK_DIR = Path(__file__).resolve().parent
PACK_ID_PATTERN = r"^[a-z0-9-]{1,40}$"


class PackQuestion(BaseModel):
    model_config = ConfigDict(extra="forbid")

    topic_tag: str = Field(min_length=1, max_length=60)
    question: str = Field(min_length=5, max_length=1000)
    hint: str = Field(default="", max_length=500)
    answer: str = Field(min_length=2, max_length=2000)
    code_snippet: str = Field(default="", max_length=4000)
    options: list[str] = Field(min_length=4, max_length=4)
    correct_index: int = Field(ge=0, le=3)
    difficulty: Literal["beginner", "intermediate", "advanced"]
    track: str | None = Field(default=None, max_length=60)
    starter_order: int | None = Field(default=None, ge=1)
    source_excerpt: str = Field(default="", max_length=1000)

    @field_validator("topic_tag", "question", "hint", "answer", "code_snippet", "source_excerpt")
    @classmethod
    def _no_outer_whitespace(cls, value: str) -> str:
        # Installed cards are matched to pack cards by exact question text; the Vault stores stripped text.
        if value != value.strip():
            raise ValueError("không được có khoảng trắng ở đầu/cuối")
        return value

    @field_validator("options")
    @classmethod
    def _distinct_options(cls, value: list[str]) -> list[str]:
        if any(not o.strip() or o != o.strip() for o in value) or len(set(value)) != len(value):
            raise ValueError("4 phương án phải khác nhau, không rỗng")
        return value


class PackStudyDay(BaseModel):
    model_config = ConfigDict(extra="forbid")

    day: str = Field(pattern=r"^\d{2}/\d{2}$")
    name: str = Field(min_length=2, max_length=80)
    goal: str = Field(min_length=2, max_length=300)
    minutes: int = Field(ge=1, le=180)


class PackReference(BaseModel):
    model_config = ConfigDict(extra="forbid")

    title: str = Field(min_length=2, max_length=120)
    note: str = Field(min_length=2, max_length=350)
    url: str = Field(pattern=r"^https://[^\s]+$", max_length=500)


class ContentPack(BaseModel):
    model_config = ConfigDict(extra="forbid")

    id: str = Field(pattern=PACK_ID_PATTERN)
    title: str = Field(min_length=2, max_length=80)
    description: str = Field(min_length=2, max_length=300)
    category: str = Field(min_length=2, max_length=80)
    order: int = Field(ge=1, description="Position in the library, easiest topic first")
    questions: list[PackQuestion] = Field(min_length=1, max_length=200)
    study_plan: list[PackStudyDay] = Field(default_factory=list, max_length=10)
    references: list[PackReference] = Field(default_factory=list, max_length=10)

    @model_validator(mode="after")
    def _unique_questions(self) -> "ContentPack":
        texts = [q.question for q in self.questions]
        if len(set(texts)) != len(texts):
            raise ValueError(f"gói {self.id} có câu hỏi trùng nhau")
        if self.study_plan:
            days = [d.day for d in self.study_plan]
            if len(days) != len(set(days)) or any(not any(q.topic_tag.startswith(day + " · ") for q in self.questions) for day in days):
                raise ValueError("Lộ trình phải có ngày duy nhất và ít nhất một câu cho mỗi ngày")
            if any(not any(q.topic_tag.startswith(day + " · ") for day in days) for q in self.questions):
                raise ValueError("Mỗi câu trong gói lộ trình phải thuộc một ngày đã khai báo")
        return self


def load_packs(directory: Path = PACK_DIR) -> dict[str, ContentPack]:
    """Read and validate every ``*.json`` pack; raise on any invalid file so a broken pack never ships."""
    packs: dict[str, ContentPack] = {}
    seen_questions: dict[str, str] = {}
    for path in sorted(directory.glob("*.json")):
        pack = ContentPack.model_validate(json.loads(path.read_text(encoding="utf-8")))
        if pack.id != path.stem:
            raise ValueError(f"{path.name}: id '{pack.id}' phải trùng tên file")
        for q in pack.questions:
            if q.question in seen_questions:
                raise ValueError(f"câu hỏi xuất hiện ở cả gói {seen_questions[q.question]} và {pack.id}: {q.question}")
            seen_questions[q.question] = pack.id
        packs[pack.id] = pack
    if len({p.order for p in packs.values()}) != len(packs):
        raise ValueError("hai gói không được trùng order")
    return dict(sorted(packs.items(), key=lambda item: item[1].order))


def card_fields(pack: ContentPack, question: PackQuestion) -> dict[str, Any]:
    """The Vault fields of one pack card (everything except bookkeeping such as ``starter_order``)."""
    fields = {"category": pack.category, **question.model_dump(exclude={"starter_order", "track"})}
    # Preserve the legacy starter layout when no source is supplied.
    if not question.source_excerpt:
        fields.pop("source_excerpt", None)
    return fields


def starter_questions(packs: dict[str, ContentPack]) -> list[dict[str, Any]]:
    """Starter cards in ``starter_order``; registration takes the first 6, guests and the demo user take all."""
    marked = [(q.starter_order, card_fields(p, q)) for p in packs.values() for q in p.questions if q.starter_order]
    orders = [order for order, _ in marked]
    if sorted(orders) != list(range(1, len(orders) + 1)):
        raise ValueError(f"starter_order phải liên tục từ 1, đang là {sorted(orders)}")
    return [card for _, card in sorted(marked, key=lambda item: item[0])]


PACKS = load_packs()
