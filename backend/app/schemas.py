"""Pydantic v2 request and response schemas."""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field


class RegisterRequest(BaseModel):
    email: str = Field(min_length=4, max_length=120)
    username: str = Field(min_length=2, max_length=80)
    password: str = Field(min_length=6, max_length=128)
    title: str = Field(default="Laravel Architect", max_length=80)


class LoginRequest(BaseModel):
    email: str = Field(min_length=4, max_length=120)
    password: str = Field(min_length=1, max_length=128)


class ProfileUpdateRequest(BaseModel):
    username: str | None = Field(default=None, min_length=2, max_length=80)
    title: str | None = Field(default=None, min_length=2, max_length=80)
    avatar_url: str | None = Field(default=None, max_length=500)
    daily_goal: int | None = Field(default=None, ge=1, le=100)
    reminder_time: str | None = Field(default=None, pattern=r"^\d{2}:\d{2}$")
    reminder_enabled: bool | None = None
    preferred_topics: list[str] | None = None
    ai_provider: Literal["builtin", "gemini", "openai"] | None = None


class QuestionCreate(BaseModel):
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


class QuestionUpdate(BaseModel):
    category: str | None = Field(default=None, min_length=2, max_length=80)
    topic_tag: str | None = Field(default=None, max_length=60)
    question: str | None = Field(default=None, min_length=5, max_length=1000)
    hint: str | None = Field(default=None, max_length=500)
    answer: str | None = Field(default=None, min_length=2, max_length=2000)
    code_snippet: str | None = Field(default=None, max_length=4000)
    options: list[str] | None = None
    correct_index: int | None = Field(default=None, ge=0, le=5)
    difficulty: Literal["beginner", "intermediate", "advanced"] | None = None


class BulkSaveRequest(BaseModel):
    questions: list[QuestionCreate] = Field(min_length=1, max_length=30)


class AnalyzeRequest(BaseModel):
    raw_text: str = Field(min_length=10, max_length=15000)
    max_questions: int = Field(default=5, ge=1, le=12)
    preferred_category: str | None = Field(default=None, max_length=80)
    provider: Literal["auto", "builtin", "gemini", "openai"] = "auto"


class StudyAnswerRequest(BaseModel):
    question_id: int
    quality: int = Field(ge=1, le=5, description="1=Again, 3=Hard, 4=Good, 5=Easy")
    selected_option_index: int | None = Field(default=None, ge=0, le=5)
    mode: Literal["flashcard", "quiz", "due_review"] = "flashcard"
    session_id: int | None = None


class StudySessionCompleteRequest(BaseModel):
    mode: Literal["flashcard", "quiz", "due_review"]
    category: str = Field(default="All", max_length=80)
    total_questions: int = Field(ge=1, le=100)
    correct_count: int = Field(ge=0, le=100)
    xp_earned: int = Field(ge=0, le=5000)
    duration_seconds: int = Field(default=0, ge=0, le=86400)
