"""Vietnamese messages for request validation errors (422).

The web and mobile clients show `detail[0].msg` as-is, so Pydantic's English text ("String should have at least
6 characters") reached Vietnamese users. Only `msg` is rewritten; `type`, `loc`, `input` and `ctx` keep FastAPI's shape.
"""

from __future__ import annotations

from typing import Any

FIELD_LABELS = {
    "email": "Email",
    "username": "Tên",
    "password": "Mật khẩu",
    "title": "Danh hiệu",
    "avatar_url": "Ảnh đại diện",
    "daily_goal": "Mục tiêu mỗi ngày",
    "reminder_time": "Giờ nhắc",
    "reminder_enabled": "Bật nhắc",
    "preferred_topics": "Chủ đề yêu thích",
    "pack_id": "Mã gói",
    "onboarded": "Hoàn tất hướng dẫn",
    "ai_provider": "Bộ phân tích AI",
    "category": "Danh mục",
    "topic_tag": "Thẻ chủ đề",
    "question": "Câu hỏi",
    "hint": "Gợi ý",
    "answer": "Đáp án",
    "code_snippet": "Đoạn code",
    "options": "Các lựa chọn",
    "correct_index": "Đáp án đúng",
    "difficulty": "Độ khó",
    "questions": "Danh sách câu hỏi",
    "raw_text": "Nội dung",
    "max_questions": "Số câu hỏi",
    "quality": "Mức độ nhớ",
    "mode": "Chế độ học",
    "total_questions": "Tổng số câu",
    "correct_count": "Số câu đúng",
    "xp_earned": "XP",
    "duration_seconds": "Thời lượng",
    "question_id": "Mã câu hỏi",
    "selected_option_index": "Lựa chọn đã chọn",
    "session_id": "Phiên học",
    "source_type": "Nguồn",
    "source_excerpt": "Trích đoạn nguồn",
    "preferred_category": "Danh mục ưu tiên",
    "provider": "Bộ phân tích",
    "due_only": "Chỉ thẻ đến hạn",
    "limit": "Giới hạn",
    "search": "Tìm kiếm",
}

# Name of one item when the field is a list: ("questions", 1, "category") -> "Câu hỏi #2 · Danh mục".
ITEM_LABELS = {"questions": "Câu hỏi", "options": "Lựa chọn", "preferred_topics": "Chủ đề"}


def _field(loc: tuple[Any, ...] | list[Any]) -> str | None:
    parts = [part for part in loc if part not in ("body", "query", "path")]
    labels = []
    for i, part in enumerate(parts):
        if isinstance(part, int):
            continue
        name = str(part)
        index = parts[i + 1] if i + 1 < len(parts) else None
        if isinstance(index, int):
            labels.append(f"{ITEM_LABELS.get(name, FIELD_LABELS.get(name, name))} #{index + 1}")
        else:
            labels.append(FIELD_LABELS.get(name, name))
    return " · ".join(labels) or None


def _message(error: dict[str, Any]) -> str:
    kind = error.get("type", "")
    ctx = error.get("ctx") or {}
    if kind == "value_error":  # our own validators: the text after Pydantic's prefix is already Vietnamese
        return str(error.get("msg", "")).removeprefix("Value error, ")
    if kind == "json_invalid":
        return "Dữ liệu gửi lên không phải JSON hợp lệ"
    simple = {
        "missing": "bắt buộc nhập",
        "string_too_short": f"cần ít nhất {ctx.get('min_length')} ký tự",
        "string_too_long": f"tối đa {ctx.get('max_length')} ký tự",
        "too_short": f"cần ít nhất {ctx.get('min_length')} mục",
        "too_long": f"tối đa {ctx.get('max_length')} mục",
        "greater_than_equal": f"phải lớn hơn hoặc bằng {ctx.get('ge')}",
        "less_than_equal": f"phải nhỏ hơn hoặc bằng {ctx.get('le')}",
        "string_pattern_mismatch": "sai định dạng",
        "literal_error": "giá trị không hợp lệ",
        "string_type": "phải là chuỗi ký tự",
        "int_type": "phải là số nguyên",
        "int_parsing": "phải là số nguyên",
        "int_from_float": "phải là số nguyên",
        "bool_type": "phải là đúng/sai",
        "bool_parsing": "phải là đúng/sai",
        "list_type": "phải là danh sách",
        "model_attributes_type": "dữ liệu không hợp lệ",
        "dict_type": "dữ liệu không hợp lệ",
    }.get(kind)
    if simple is None:
        return str(error.get("msg", "Dữ liệu không hợp lệ"))
    field = _field(error.get("loc", ()))
    return f"{field}: {simple}" if field else simple[:1].upper() + simple[1:]


def localize(errors: list[dict[str, Any]]) -> list[dict[str, Any]]:
    return [{**error, "msg": _message(error)} for error in errors]
