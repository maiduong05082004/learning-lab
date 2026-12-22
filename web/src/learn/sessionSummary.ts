// Copy of mobile/src/learn/sessionSummary.ts (tested there: mobile/tests/sessionSummary.test.ts). Change both together.
import type { QuestionItem } from "../types";

/** One graded answer of the current session, as the Learn screen records it after POST /api/study/answer. */
export interface SessionAnswer {
  question: QuestionItem;
  correct: boolean;
  xp: number;
  selectedIndex?: number;
}

export interface SessionSummaryData {
  total: number;
  correct: number;
  /** Cards answered wrong (or rated "Quên"), once each, in the order they were met. */
  wrong: QuestionItem[];
  wrongSelections: Record<number, number>;
  /** Whole percent of correct answers; 0 for an empty session. */
  accuracy: number;
  xp: number;
  duration: string;
  headline: string;
}

export interface GoalProgress {
  done: number;
  target: number;
  /** 0–100, capped at 100 once the goal is met. */
  percent: number;
  met: boolean;
  remaining: number;
}

/** "45 giây", "3 phút 05 giây", "1 giờ 02 phút". */
export function formatDuration(totalSeconds: number): string {
  const s = Math.max(0, Math.round(totalSeconds));
  if (s < 60) return `${s} giây`;
  const pad = (n: number) => String(n).padStart(2, "0");
  if (s < 3600) return `${Math.floor(s / 60)} phút ${pad(s % 60)} giây`;
  return `${Math.floor(s / 3600)} giờ ${pad(Math.floor((s % 3600) / 60))} phút`;
}

export function summaryHeadline(accuracy: number, total: number): string {
  if (total === 0) return "Phiên học đã kết thúc";
  if (accuracy >= 90) return "Xuất sắc!";
  if (accuracy >= 70) return "Làm tốt lắm!";
  if (accuracy >= 40) return "Đang tiến bộ!";
  return "Đừng nản, ôn lại là nhớ!";
}

export function summarizeSession(answers: SessionAnswer[], durationSeconds: number): SessionSummaryData {
  const total = answers.length;
  const correct = answers.filter((a) => a.correct).length;
  const wrong: QuestionItem[] = [];
  const wrongSelections: Record<number, number> = {};
  for (const a of answers) {
    if (!a.correct && !wrong.some((q) => q.id === a.question.id)) {
      wrong.push(a.question);
      if (a.selectedIndex !== undefined) wrongSelections[a.question.id] = a.selectedIndex;
    }
  }
  const accuracy = total === 0 ? 0 : Math.round((correct / total) * 100);
  return {
    total,
    correct,
    wrong,
    wrongSelections,
    accuracy,
    xp: answers.reduce((sum, a) => sum + a.xp, 0),
    duration: formatDuration(durationSeconds),
    headline: summaryHeadline(accuracy, total),
  };
}

/** Today's progress toward the daily goal, from /api/stats/overview (today_reviews, daily_goal). */
export function goalProgress(todayReviews: number, dailyGoal: number): GoalProgress {
  const target = Math.max(1, dailyGoal);
  const done = Math.max(0, todayReviews);
  return {
    done,
    target,
    percent: Math.min(100, Math.round((done / target) * 100)),
    met: done >= target,
    remaining: Math.max(0, target - done),
  };
}
