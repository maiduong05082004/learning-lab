import assert from "node:assert/strict";
import test from "node:test";
import { formatDuration, goalProgress, summarizeSession, summaryHeadline } from "../src/learn/sessionSummary.ts";
import type { QuestionItem } from "../src/types/index.ts";

const q = (id: number) => ({ id, question: `Câu ${id}` }) as QuestionItem;

test("the summary counts answers, XP and lists each wrong card once in order", () => {
  const s = summarizeSession(
    [
      { question: q(1), correct: true, xp: 30 },
      { question: q(2), correct: false, xp: 5 },
      { question: q(3), correct: false, xp: 5 },
      { question: q(2), correct: false, xp: 5 },
    ],
    185
  );
  assert.equal(s.total, 4);
  assert.equal(s.correct, 1);
  assert.equal(s.accuracy, 25);
  assert.equal(s.xp, 45);
  assert.deepEqual(s.wrong.map((x) => x.id), [2, 3]);
  assert.equal(s.duration, "3 phút 05 giây");
});

test("an empty session does not divide by zero", () => {
  const s = summarizeSession([], 0);
  assert.equal(s.accuracy, 0);
  assert.deepEqual(s.wrong, []);
  assert.equal(s.headline, "Phiên học đã kết thúc");
});

test("durations read naturally in Vietnamese", () => {
  assert.equal(formatDuration(45), "45 giây");
  assert.equal(formatDuration(60), "1 phút 00 giây");
  assert.equal(formatDuration(3720), "1 giờ 02 phút");
});

test("the headline follows accuracy", () => {
  assert.equal(summaryHeadline(100, 5), "Xuất sắc!");
  assert.equal(summaryHeadline(70, 10), "Làm tốt lắm!");
  assert.equal(summaryHeadline(40, 5), "Đang tiến bộ!");
  assert.equal(summaryHeadline(20, 5), "Đừng nản, ôn lại là nhớ!");
});

test("goal progress caps at 100% and reports what is left", () => {
  assert.deepEqual(goalProgress(4, 10), { done: 4, target: 10, percent: 40, met: false, remaining: 6 });
  assert.deepEqual(goalProgress(25, 20), { done: 25, target: 20, percent: 100, met: true, remaining: 0 });
  assert.equal(goalProgress(3, 0).target, 1);
});

test("wrong-answer summary retains the chosen option for later correction", () => {
  const q = { id: 999 } as QuestionItem;
  const result = summarizeSession([{ question: q, correct: false, xp: 5, selectedIndex: 2 }], 10);
  assert.equal(result.wrongSelections[999], 2);
});
