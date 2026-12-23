"""P11: built-in question packs, the pack library API and starter cards drawn from the packs."""

from __future__ import annotations

import json
import re
import sqlite3
import threading
import time
from collections import Counter
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.packs import PACKS, load_packs
from app.seed import STARTER_QUESTIONS

REPO = Path(__file__).resolve().parents[2]
LEARN_SCREENS = ("web/src/pages/LearnPage.tsx", "mobile/src/screens/LearnScreen.tsx")
# P16: the math curriculum in docs/math, one path per Learn category, parts in learning order.
MATH_PATHS = {
    "Toán phổ thông": [
        "math-foundation-1", "math-foundation-2", "math-school-1", "math-school-2", "math-school-3",
    ],
    "Giải tích": ["calculus-1", "calculus-2", "calculus-3"],
    "Xác suất – Thống kê": ["probability-statistics-1", "probability-statistics-2"],
    "Đại số tuyến tính": ["linear-algebra-1", "linear-algebra-2", "linear-algebra-3"],
}


def learn_categories(relative_path: str) -> set[str]:
    """The category chips a Learn screen offers, read from its `CATEGORIES` list so the two never drift apart."""
    source = (REPO / relative_path).read_text(encoding="utf-8")
    block = re.search(r"const CATEGORIES = \[(.*?)\];", source, re.S)
    assert block, f"{relative_path}: không tìm thấy danh sách CATEGORIES"
    return set(re.findall(r'"([^"]+)"', block.group(1)))


@pytest.fixture()
def env(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    db_file = tmp_path / "packs.db"
    monkeypatch.setenv("LEARNING_LAB_DB_PATH", str(db_file))

    from app import config
    from app.main import create_app

    monkeypatch.setattr(config, "DB_PATH", db_file)
    with TestClient(create_app()) as client:
        yield client, db_file


def auth(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def register(client: TestClient, email: str) -> str:
    res = client.post("/api/auth/register", json={"email": email, "username": "Lan", "password": "secret123"})
    assert res.status_code == 201, res.text
    return res.json()["access_token"]


def packs_by_id(client: TestClient, token: str) -> dict[str, dict]:
    res = client.get("/api/packs", headers=auth(token))
    assert res.status_code == 200, res.text
    return {p["id"]: p for p in res.json()["items"]}


def vault_questions(db_file: Path, token_user_id: int) -> list[str]:
    with sqlite3.connect(db_file) as conn:
        return [r[0] for r in conn.execute("SELECT question FROM questions WHERE user_id = ?", (token_user_id,))]


# ---- pack files -------------------------------------------------------------------------------


def test_packs_load_in_learning_order_with_learn_categories():
    assert list(PACKS) == [
        "php-basics", "oop", "solid", "laravel", "sql", "design-patterns",
        "algorithms-1", "algorithms-2", "algorithms-3", "nextjs",  # P15
        *MATH_PATHS["Toán phổ thông"], *MATH_PATHS["Giải tích"],  # P16
        *MATH_PATHS["Xác suất – Thống kê"], *MATH_PATHS["Đại số tuyến tính"],
        "vinuni-ai-sprint",
    ]
    screens = {path: learn_categories(path) for path in LEARN_SCREENS}
    assert screens[LEARN_SCREENS[0]] == screens[LEARN_SCREENS[1]]
    for pack in PACKS.values():
        # A pack whose category has no chip could only be studied under "Tất cả chủ đề".
        assert pack.category in screens[LEARN_SCREENS[0]], pack.id
        assert 10 <= len(pack.questions) <= (200 if pack.id == "vinuni-ai-sprint" else 30), pack.id


@pytest.mark.parametrize("category", ["Algorithms", *MATH_PATHS])
def test_each_path_goes_from_basic_to_advanced(category: str):
    """P15, P16: the packs of a path are its parts in order, so each part is harder on average than the last."""
    rank = {"beginner": 0, "intermediate": 1, "advanced": 2}
    ids = MATH_PATHS.get(category, [f"algorithms-{n}" for n in (1, 2, 3)])
    parts = [PACKS[pack_id] for pack_id in ids]
    assert [p.order for p in parts] == sorted(p.order for p in parts)
    assert {p.category for p in parts} == {category}
    averages = [sum(rank[q.difficulty] for q in p.questions) / len(p.questions) for p in parts]
    assert averages == sorted(averages) and len(set(averages)) == len(parts), averages


def test_math_packs_write_formulas_in_unicode_not_latex():
    """P16: cards show plain text, so a LaTeX formula such as $\\frac{1}{2}$ would show its source."""
    for ids in MATH_PATHS.values():
        for pack_id in ids:
            for q in PACKS[pack_id].questions:
                for text in (q.question, q.hint, q.answer, q.code_snippet, *q.options):
                    assert "$" not in text and "\\" not in text, (pack_id, q.question)


def test_correct_answers_are_not_always_the_first_option():
    positions = Counter(q.correct_index for p in PACKS.values() for q in p.questions)
    total = sum(positions.values())
    assert all(positions[i] / total >= 0.15 for i in range(4)), positions
    for pack in PACKS.values():
        assert len({q.correct_index for q in pack.questions}) >= 3, pack.id


def strictly_longest_correct(packs) -> int:
    """How many questions have a correct option longer than every other option."""
    count = 0
    for pack in packs:
        for q in pack.questions:
            lengths = [len(o) for o in q.options]
            if lengths[q.correct_index] == max(lengths) and lengths.count(max(lengths)) == 1:
                count += 1
    return count


def test_the_longest_option_is_rarely_the_answer():
    """Review P11 S1: picking the longest option used to be right in 63 of 72 questions."""
    total = sum(len(p.questions) for p in PACKS.values())
    assert strictly_longest_correct(PACKS.values()) / total <= 0.25  # no better than a blind guess
    for pack in PACKS.values():
        assert strictly_longest_correct([pack]) <= (50 if pack.id == "vinuni-ai-sprint" else 4), pack.id


def test_starter_cards_come_from_the_packs_in_order():
    assert len(STARTER_QUESTIONS) == 15
    # Registration seeds the first 6: the five SOLID cards and Visibility, as before P11.
    assert [q["topic_tag"] for q in STARTER_QUESTIONS[:6]] == ["SRP", "OCP", "LSP", "ISP", "DIP", "Visibility"]
    pack_texts = {q.question for p in PACKS.values() for q in p.questions}
    assert all(q["question"] in pack_texts for q in STARTER_QUESTIONS)
    assert len({q["correct_index"] for q in STARTER_QUESTIONS}) == 4


def write_pack(directory: Path, pack_id: str, **overrides) -> None:
    question = {
        "topic_tag": "T", "question": f"Câu hỏi của {pack_id}?", "hint": "", "answer": "Đáp án",
        "code_snippet": "", "options": ["A", "B", "C", "D"], "correct_index": 1, "difficulty": "beginner",
    }
    question.update(overrides.pop("question_overrides", {}))
    doc = {"id": pack_id, "title": "Gói thử", "description": "Mô tả", "category": "PHP Basics", "order": 1, "questions": [question]}
    doc.update(overrides)
    (directory / f"{pack_id}.json").write_text(json.dumps(doc, ensure_ascii=False), encoding="utf-8")


@pytest.mark.parametrize(
    "case",
    [
        {"question_overrides": {"correct_index": 4}},
        {"question_overrides": {"options": ["A", "A", "C", "D"]}},
        {"question_overrides": {"options": ["A", "B", "C"]}},
        {"question_overrides": {"question": " Có khoảng trắng ở đầu?"}},
        {"question_overrides": {"unknown_field": 1}},
        {"id": "khac-ten-file"},
    ],
)
def test_a_broken_pack_file_stops_loading(tmp_path: Path, case: dict):
    write_pack(tmp_path, "goi-loi", **case)
    with pytest.raises(ValueError):
        load_packs(tmp_path)


def test_the_same_question_in_two_packs_stops_loading(tmp_path: Path):
    write_pack(tmp_path, "goi-a", question_overrides={"question": "Câu hỏi giống nhau?"})
    write_pack(tmp_path, "goi-b", order=2, question_overrides={"question": "Câu hỏi giống nhau?"})
    with pytest.raises(ValueError, match="cả gói"):
        load_packs(tmp_path)


def test_two_packs_with_the_same_order_stop_loading(tmp_path: Path):
    write_pack(tmp_path, "goi-a")
    write_pack(tmp_path, "goi-b")
    with pytest.raises(ValueError, match="order"):
        load_packs(tmp_path)


def test_list_is_in_learning_order(env):
    client, _ = env
    res = client.get("/api/packs", headers=auth(register(client, "lan@example.com")))
    assert [p["id"] for p in res.json()["items"]] == list(PACKS)


# ---- API --------------------------------------------------------------------------------------


def test_packs_require_a_token(env):
    client, _ = env
    assert client.get("/api/packs").status_code == 401
    assert client.post("/api/packs/sql/install").status_code == 401


def test_list_counts_the_starter_cards_a_new_account_already_has(env):
    client, _ = env
    packs = packs_by_id(client, register(client, "lan@example.com"))
    assert packs["solid"]["installed_count"] == 5
    assert packs["oop"]["installed_count"] == 0
    assert packs["php-basics"]["installed_count"] == 1
    assert packs["sql"] == {
        "id": "sql", "title": "SQL & Database", "description": PACKS["sql"].description,
        "category": "Database & SQL", "question_count": 12, "installed_count": 0,
    }

    guest = client.post("/api/auth/guest").json()["access_token"]
    guest_packs = packs_by_id(client, guest)
    assert sum(p["installed_count"] for p in guest_packs.values()) == len(STARTER_QUESTIONS)


def test_install_adds_only_missing_cards_and_is_idempotent(env):
    client, db_file = env
    token = register(client, "lan@example.com")
    user_id = client.get("/api/auth/me", headers=auth(token)).json()["id"]

    first = client.post("/api/packs/solid/install", headers=auth(token))
    assert first.status_code == 200, first.text
    assert first.json()["added"] == 7  # 12 cards, 5 already seeded at registration
    assert first.json()["pack"]["installed_count"] == 12

    again = client.post("/api/packs/solid/install", headers=auth(token)).json()
    assert again["added"] == 0 and again["unlocked_badges"] == []

    texts = vault_questions(db_file, user_id)
    assert len(texts) == len(set(texts)) == 6 + 7


def test_installed_cards_keep_the_pack_answer_and_can_be_studied(env):
    client, db_file = env
    token = register(client, "lan@example.com")
    assert client.post("/api/packs/sql/install", headers=auth(token)).json()["added"] == 12

    pack_card = PACKS["sql"].questions[-1]
    with sqlite3.connect(db_file) as conn:
        qid, correct, source, category = conn.execute(
            "SELECT id, correct_index, source_type, category FROM questions WHERE question = ?", (pack_card.question,)
        ).fetchone()
    assert (correct, source, category) == (pack_card.correct_index, "seed", "Database & SQL")

    res = client.post("/api/study/answer", headers=auth(token),
                      json={"question_id": qid, "quality": 1, "selected_option_index": correct, "mode": "quiz"})
    assert res.status_code == 200 and res.json()["is_correct"] is True


def test_one_users_install_does_not_show_for_another(env):
    client, _ = env
    a, b = register(client, "a@example.com"), register(client, "b@example.com")
    client.post("/api/packs/sql/install", headers=auth(a))
    assert packs_by_id(client, a)["sql"]["installed_count"] == 12
    assert packs_by_id(client, b)["sql"]["installed_count"] == 0


def test_unknown_pack_is_404_and_bad_id_is_422(env):
    client, _ = env
    token = register(client, "lan@example.com")
    missing = client.post("/api/packs/docker/install", headers=auth(token))
    assert missing.status_code == 404 and missing.json()["detail"] == "Không tìm thấy gói câu hỏi"

    bad = client.post("/api/packs/Bad_ID/install", headers=auth(token))
    assert bad.status_code == 422
    assert bad.json()["detail"][0]["msg"].startswith("Mã gói")


def test_two_installs_at_once_do_not_duplicate_cards(env, monkeypatch: pytest.MonkeyPatch):
    client, db_file = env
    token = register(client, "lan@example.com")
    user_id = client.get("/api/auth/me", headers=auth(token)).json()["id"]

    from app.routers import packs as packs_router

    real = packs_router.owned_questions

    def slow_owned(db, uid):  # widen the read-then-insert window so a missing lock shows up every run
        owned = real(db, uid)
        time.sleep(0.3)
        return owned

    monkeypatch.setattr(packs_router, "owned_questions", slow_owned)
    results: list[int] = []
    threads = [
        threading.Thread(target=lambda: results.append(client.post("/api/packs/oop/install", headers=auth(token)).json()["added"]))
        for _ in range(2)
    ]
    for t in threads:
        t.start()
    for t in threads:
        t.join()

    assert sorted(results) == [0, 12]
    texts = vault_questions(db_file, user_id)
    assert len(texts) == len(set(texts))


def test_vinuni_sprint_content_and_python_outputs():
    import contextlib
    import io

    pack = PACKS["vinuni-ai-sprint"]
    assert len(pack.questions) == 200
    assert [day.day for day in pack.study_plan] == ["22/12", "23/12", "24/12", "25/12"]
    assert [sum(q.topic_tag.startswith(day.day + " · ") for q in pack.questions) for day in pack.study_plan] == [50, 50, 60, 40]
    assert Counter(q.track for q in pack.questions) == {"AI": 40, "Python/data": 40, "Toán/xác suất": 30, "Logic": 30, "Tình huống": 20, "Đề thử": 40}
    assert pack.references and "VinUni" in pack.references[0].title
    assert Counter(q.correct_index for q in pack.questions) == {0: 50, 1: 50, 2: 50, 3: 50}
    snippets = 0
    for q in pack.questions:
        assert q.source_excerpt.startswith("Bài tự soạn · ")
        assert "\nhttps://" in q.source_excerpt
        if q.topic_tag.startswith("25/12"):
            assert q.hint == ""
        if q.code_snippet:
            out = io.StringIO()
            with contextlib.redirect_stdout(out):
                exec(q.code_snippet, {})
            assert out.getvalue().strip() == q.options[q.correct_index], q.question
            snippets += 1
    assert snippets >= 40


def test_vinuni_install_day_filter_sources_and_reviewed_progress(env):
    client, db_file = env
    headers = auth(register(client, "sprint@example.com"))
    initial = packs_by_id(client, headers["Authorization"].split()[1])["vinuni-ai-sprint"]
    assert initial["installed_count"] == 0
    assert [day["reviewed_count"] for day in initial["study_plan"]] == [0, 0, 0, 0]
    res = client.post("/api/packs/vinuni-ai-sprint/install", headers=headers)
    assert res.status_code == 200 and res.json()["added"] == 200
    assert client.post("/api/packs/vinuni-ai-sprint/install", headers=headers).json()["added"] == 0
    for day in (22, 23, 24, 25):
        query = {"mode": "all", "category": "AI Thực chiến", "topic_prefix": f"{day}/12 · "}
        cards = client.get("/api/study/queue", headers=headers, params=query).json()["items"]
        assert len(cards) == 10
        assert all(q["topic_tag"].startswith(f"{day}/12 · ") and q["source_excerpt"] for q in cards)
        if day == 22:
            card = cards[0]
            assert client.post("/api/study/answer", headers=headers, json={
                "question_id": card["id"], "quality": 5, "selected_option_index": card["correct_index"], "mode": "quiz"
            }).json()["is_correct"] is True
    mock = client.get("/api/study/queue", headers=headers, params={"mode":"all", "category":"AI Thực chiến", "topic_prefix":"25/12 · ", "limit":40}).json()["items"]
    assert len(mock) == 40 and len({q["id"] for q in mock}) == 40
    assert client.get("/api/study/queue", headers=headers, params={"mode":"weak", "category":"AI Thực chiến", "topic_prefix":"22/12 · "}).json()["items"] == []
    assert client.post("/api/study/answer", headers=headers, json={
        "question_id": card["id"], "quality": 1, "selected_option_index": (card["correct_index"] + 1) % 4, "mode": "quiz"
    }).json()["is_correct"] is False
    weak = client.get("/api/study/queue", headers=headers, params={"mode":"weak", "category":"AI Thực chiến", "topic_prefix":"22/12 · "}).json()["items"]
    assert [q["id"] for q in weak] == [card["id"]]
    # Literal prefix: SQL LIKE wildcards in client input must not broaden the selection.
    assert client.get("/api/study/queue", headers=headers, params={"mode": "all", "topic_prefix": "%"}).json()["items"] == []
    # A due queue that falls back to free practice must retain both the category and the date.
    with sqlite3.connect(db_file) as conn:
        conn.execute("UPDATE questions SET next_review_at = '2099-01-01T00:00:00+00:00'")
    fallback = client.get("/api/study/queue", headers=headers, params={
        "mode": "due", "category": "AI Thực chiến", "topic_prefix": "23/12 · "
    }).json()
    assert fallback["is_fallback_practice"] is True
    assert len(fallback["items"]) == 10 and all(q["topic_tag"].startswith("23/12 · ") for q in fallback["items"])
    after = client.get("/api/packs", headers=headers).json()["items"][-1]
    assert [day["reviewed_count"] for day in after["study_plan"]] == [1, 0, 0, 0]
    other = packs_by_id(client, register(client, "second-sprint@example.com"))["vinuni-ai-sprint"]
    assert other["installed_count"] == 0 and all(day["reviewed_count"] == 0 for day in other["study_plan"])


def test_upgrade_existing_vinuni_40_without_losing_progress(env, monkeypatch):
    client, _ = env
    headers = auth(register(client, "upgrade-sprint@example.com"))
    expanded = PACKS["vinuni-ai-sprint"]
    # The first 40 retain their original texts and tags; recreate the prior installed pack.
    original = expanded.model_copy(update={"questions": expanded.questions[:40]})
    monkeypatch.setitem(PACKS, "vinuni-ai-sprint", original)
    assert client.post("/api/packs/vinuni-ai-sprint/install", headers=headers).json()["added"] == 40
    params = {"mode": "all", "category": "AI Thực chiến", "topic_prefix": "22/12 · "}
    card = client.get("/api/study/queue", headers=headers, params=params).json()["items"][0]
    result = client.post("/api/study/answer", headers=headers, json={
        "question_id": card["id"], "quality": 5, "selected_option_index": card["correct_index"], "mode": "quiz"
    })
    assert result.status_code == 200
    monkeypatch.setitem(PACKS, "vinuni-ai-sprint", expanded)
    res = client.post("/api/packs/vinuni-ai-sprint/install", headers=headers).json()
    assert res["added"] == 160 and res["pack"]["installed_count"] == 200
    assert res["pack"]["study_plan"][0]["reviewed_count"] == 1
    full = client.get("/api/study/queue", headers=headers, params={**params, "limit": 50}).json()["items"]
    assert len(full) == 50
    assert next(q for q in full if q["id"] == card["id"])["times_reviewed"] == 1
    assert full[-1]["id"] == card["id"]  # unseen cards first
    assert client.post("/api/packs/vinuni-ai-sprint/install", headers=headers).json()["added"] == 0
