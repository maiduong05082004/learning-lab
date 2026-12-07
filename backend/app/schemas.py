"""Pydantic v2 request and response schemas."""

from __future__ import annotations

from typing import Annotated, Any, Literal

from pydantic import BaseModel, Field, StringConstraints, model_validator


def _has_lone_surrogate(value: Any) -> bool:
    if isinstance(value, str):
        try:
            value.encode("utf-8")
        except UnicodeEncodeError:
            return True
        return False
    if isinstance(value, dict):
        return any(_has_lone_surrogate(k) or _has_lone_surrogate(v) for k, v in value.items())
    if isinstance(value, list):
        return any(_has_lone_surrogate(v) for v in value)
    return False


class RequestModel(BaseModel):
    """Base of every request body. JSON allows lone UTF-16 surrogates ("\\ud800"), but they cannot be encoded
    as UTF-8 for password hashing or SQLite, so they are rejected here (422) instead of crashing later (500)."""

    @model_validator(mode="before")
    @classmethod
    def _reject_lone_surrogates(cls, data: Any) -> Any:
        if _has_lone_surrogate(data):
            raise ValueError("Văn bản chứa ký tự không hợp lệ")
        return data


# Identity fields: surrounding spaces are stripped before the length check, so "   " is rejected.
Email = Annotated[str, StringConstraints(strip_whitespace=True, min_length=4, max_length=120)]
DisplayName = Annotated[str, StringConstraints(strip_whitespace=True, min_length=2, max_length=80)]


class RegisterRequest(RequestModel):
    email: Email
    username: DisplayName
    password: str = Field(min_length=6, max_length=128)
    title: str = Field(default="Laravel Architect", max_length=80)


class LoginRequest(RequestModel):
    email: Email
    password: str = Field(min_length=1, max_length=128)


class UpgradeGuestRequest(RequestModel):
    email: Email
    username: DisplayName
    password: str = Field(min_length=6, max_length=128)
    title: str | None = Field(default=None, max_length=80)


class DeleteAccountRequest(RequestModel):
    password: str | None = Field(default=None, max_length=128)


class ProfileUpdateRequest(RequestModel):
    username: str | None = Field(default=None, min_length=2, max_length=80)
    title: str | None = Field(default=None, min_length=2, max_length=80)
    avatar_url: str | None = Field(default=None, max_length=500)
    daily_goal: int | None = Field(default=None, ge=1, le=100)
    reminder_time: str | None = Field(default=None, pattern=r"^([01]\d|2[0-3]):[0-5]\d$")
    reminder_enabled: bool | None = None
    preferred_topics: list[Annotated[str, StringConstraints(max_length=80)]] | None = Field(default=None, max_length=20)
    ai_provider: Literal["builtin", "gemini", "openai"] | None = None
    onboarded: Literal[True] | None = None  # finishing the first-run guide cannot be undone


class QuestionCreate(RequestModel):
    category: str = Field(min_length=2, max_length=80)
    topic_tag: str = Field(default="PHP/Laravel", max_length=60)
    question: str = Field(min_length=5, max_length=1000)
    hint: str = Field(default="", max_length=500)
    answer: str = Field(min_length=2, max_length=2000)
    code_snippet: str = Field(default="", max_length=4000)
    options: list[str] = Field(default_factory=list, max_length=6)
    correct_index: int = Field(default=0, ge=0, le=5)
    difficulty: Literal["beginner", "intermediate", "advanced"] = "intermediate"
    source_type: Literal["manual", "analyzer", "seed"] = "manual"
    source_excerpt: str = Field(default="", max_length=1000)


class QuestionUpdate(RequestModel):
    category: str | None = Field(default=None, min_length=2, max_length=80)
    topic_tag: str | None = Field(default=None, max_length=60)
    question: str | None = Field(default=None, min_length=5, max_length=1000)
    hint: str | None = Field(default=None, max_length=500)
    answer: str | None = Field(default=None, min_length=2, max_length=2000)
    code_snippet: str | None = Field(default=None, max_length=4000)
    options: list[str] | None = None
    correct_index: int | None = Field(default=None, ge=0, le=5)
    difficulty: Literal["beginner", "intermediate", "advanced"] | None = None


class BulkSaveRequest(RequestModel):
    questions: list[QuestionCreate] = Field(min_length=1, max_length=30)


class AnalyzeRequest(RequestModel):
    raw_text: str = Field(min_length=10, max_length=15000)
    max_questions: int = Field(default=5, ge=1, le=12)
    preferred_category: str | None = Field(default=None, max_length=80)
    provider: Literal["auto", "builtin", "gemini", "openai"] = "auto"


class StudyAnswerRequest(RequestModel):
    question_id: int
    quality: int = Field(ge=1, le=5, description="1=Again, 3=Hard, 4=Good, 5=Easy")
    selected_option_index: int | None = Field(default=None, ge=0, le=5)
    mode: Literal["flashcard", "quiz", "due_review"] = "flashcard"
    session_id: int | None = None


class StudySessionCompleteRequest(RequestModel):
    mode: Literal["flashcard", "quiz", "due_review"]
    category: str = Field(default="All", max_length=80)
    total_questions: int = Field(ge=1, le=100)
    correct_count: int = Field(ge=0, le=100)
    xp_earned: int = Field(ge=0, le=5000)
    duration_seconds: int = Field(default=0, ge=0, le=86400)
