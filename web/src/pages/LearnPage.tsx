import React, { useCallback, useEffect, useRef, useState } from "react";
import { ApiError, api } from "../api/client";
import { SessionSummary } from "../components/SessionSummary";
import { StudyCard } from "../components/StudyCard";
import { createGradeLock } from "../learn/gradeLock";
import { goalProgress, summarizeSession, type GoalProgress, type SessionAnswer } from "../learn/sessionSummary";
import { RATING_KEYS, claimShortcutKey, isFlipKey, isNextKey, optionIndexForKey } from "../learn/shortcuts";
import { SPRINT_CATEGORY, VinuniSprint, type SprintDay } from "../components/VinuniSprint";
import type { QuestionItem, StudyAnswerResponse } from "../types";

interface LearnPageProps {
  initialCategory?: string;
  onStudyProgress: () => void;
  onGoAnalyze: () => void;
  /** Opens Profile → Thư viện câu hỏi; the empty Learn screen offers it before the AI analyzer. */
  onOpenLibrary?: () => void;
}

const CATEGORIES = [
  "All",
  "AI Thực chiến",
  "SOLID Principles",
  "PHP Basics",
  "Laravel Advanced",
  "Database & SQL",
  "OOP & Design Patterns",
  "Algorithms",
  "Next.js & React",
  "Toán phổ thông",
  "Giải tích",
  "Xác suất – Thống kê",
  "Đại số tuyến tính",
  "Custom Notes",
];

export const LearnPage: React.FC<LearnPageProps> = ({ initialCategory = "All", onStudyProgress, onGoAnalyze, onOpenLibrary }) => {
  const [studyMode, setStudyMode] = useState<"flashcard" | "quiz">("flashcard");
  const [queueFilter, setQueueFilter] = useState<"due" | "all" | "weak">(initialCategory === SPRINT_CATEGORY ? "all" : "due");
  const [category, setCategory] = useState<string>(initialCategory);
  const [sprintDay, setSprintDay] = useState<SprintDay>("22/12");
  const isMock = category === SPRINT_CATEGORY && sprintDay === "25/12" && queueFilter === "all";
  const selectCategory = (cat: string) => { setCategory(cat); if (cat === SPRINT_CATEGORY) { setQueueFilter("all"); if (sprintDay === "25/12") setStudyMode("quiz"); } };
  const selectSprintDay = (day: SprintDay) => { setSprintDay(day); setQueueFilter("all"); setStudyMode(day === "25/12" ? "quiz" : "flashcard"); };
  const [queue, setQueue] = useState<QuestionItem[]>([]);
  const [dueCount, setDueCount] = useState<number>(0);
  const [isFallback, setIsFallback] = useState<boolean>(false);
  const [index, setIndex] = useState<number>(0);
  const [showAnswer, setShowAnswer] = useState<boolean>(false);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [lastResult, setLastResult] = useState<StudyAnswerResponse | null>(null);
  const [answers, setAnswers] = useState<SessionAnswer[]>([]);
  const [sessionDone, setSessionDone] = useState<boolean>(false);
  const [goal, setGoal] = useState<GoalProgress | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [canSkipCard, setCanSkipCard] = useState<boolean>(false);
  const [gradeLock] = useState(createGradeLock);
  // Bumped by every loadQueue: an answer or queue that comes back after the round changed is dropped (review P13 N1).
  const roundRef = useRef(0);
  const [startedAt, setStartedAt] = useState<number>(() => Date.now());
  const [finishedAt, setFinishedAt] = useState<number>(() => Date.now());

  const loadQueue = useCallback(async () => {
    const round = ++roundRef.current;
    setLoading(true);
    // An answer of the old round may still be on its way: it no longer locks or disables any card (the card is hidden
    // while the queue loads, and stays usable if loading fails).
    gradeLock.release();
    setSubmitting(false);
    setSubmitError(null);
    setCanSkipCard(false);
    try {
      const res = await api.getStudyQueue({ mode: queueFilter, category, limit: category === SPRINT_CATEGORY && sprintDay === "25/12" && queueFilter === "all" ? 40 : 10, topic_prefix: category === SPRINT_CATEGORY ? sprintDay + " · " : undefined });
      if (round !== roundRef.current) return;
      setQueue(res.items);
      setDueCount(res.due_count);
      setIsFallback(res.is_fallback_practice);
      setIndex(0);
      setShowAnswer(false);
      setSelectedOpt(null);
      setLastResult(null);
      setSessionDone(false);
      setAnswers([]);
      setGoal(null);
      setStartedAt(Date.now());
    } finally {
      if (round === roundRef.current) setLoading(false);
    }
  }, [queueFilter, category, sprintDay, gradeLock]);

  useEffect(() => {
    void loadQueue();
  }, [loadQueue]);

  const current = queue[index];

  // Callers take gradeLock first: it stops a second click or key press for the same card, even one that lands after
  // the answer came back but before React re-rendered, while the old key listener is still attached (review P13 M2).
  const sendAnswer = async (card: QuestionItem, quality: number, optIdx?: number) => {
    setSubmitting(true);
    setSubmitError(null);
    setCanSkipCard(false);
    const round = roundRef.current;
    let graded = false;
    try {
      const res = await api.submitAnswer({
        question_id: card.id,
        quality,
        selected_option_index: optIdx,
        mode: queueFilter === "due" ? "due_review" : isMock ? "quiz" : studyMode,
      });
      // The server counted the answer even if the round has changed since: refresh XP and the due count (review P13 N6).
      if (!isMock) onStudyProgress();
      if (round !== roundRef.current) return;
      graded = true;
      setLastResult(res);
      setShowAnswer(!isMock);
      const nextAnswers = [...answers, { question: card, correct: res.is_correct, xp: res.xp_earned, selectedIndex: optIdx }];
      setAnswers(nextAnswers);

      // Record the session after the last card. Not awaited: the next round must not wait for it to finish.
      if (index + 1 >= queue.length) {
        const now = Date.now();
        setFinishedAt(now);
        const summary = summarizeSession(nextAnswers, 0);
        api
          .completeSession({
            mode: queueFilter === "due" ? "due_review" : isMock ? "quiz" : studyMode,
            category,
            total_questions: summary.total,
            correct_count: summary.correct,
            xp_earned: summary.xp,
            duration_seconds: Math.max(5, Math.round((now - startedAt) / 1000)),
          })
          .catch(() => undefined);
      }
    } catch (err) {
      if (round === roundRef.current) {
        if (optIdx !== undefined) setSelectedOpt(null);
        if (err instanceof ApiError && err.status === 401) {
          setSubmitError("Phiên đăng nhập đã hết hạn, hãy tải lại trang");
          setCanSkipCard(false);
        } else if (err instanceof ApiError && err.status >= 400 && err.status < 500) {
          setSubmitError(err.message || "Không gửi được câu trả lời");
          setCanSkipCard(true);
        } else {
          setSubmitError("Không gửi được, thử lại");
          setCanSkipCard(false);
        }
      }
    } finally {
      // A new round has reset the lock and `submitting` when it started.
      if (round === roundRef.current) {
        gradeLock.settle(graded);
        setSubmitting(false);
      }
    }
  };

  const handleSubmitQuality = (quality: number) => {
    if (!current || !gradeLock.take()) return;
    void sendAnswer(current, quality);
  };

  const chooseOption = (idx: number) => {
    if (!current || lastResult !== null || !gradeLock.take()) return;
    setSelectedOpt(idx);
    void sendAnswer(current, idx === current.correct_index ? 5 : 1, idx);
  };

  const handleNext = () => {
    setSubmitError(null);
    setCanSkipCard(false);
    if (index + 1 >= queue.length) {
      if (lastResult === null) setFinishedAt(Date.now());
      if (isMock) onStudyProgress();
      setSessionDone(true);
      api
        .getStatsOverview()
        .then((stats) => setGoal(goalProgress(stats.today_reviews, stats.daily_goal)))
        .catch(() => setGoal(null));
      return;
    }
    gradeLock.release();
    setIndex((prev) => prev + 1);
    setShowAnswer(false);
    setSelectedOpt(null);
    setLastResult(null);
  };

  // Keyboard shortcuts for the card being studied; the wrong-card review (WrongCardReview) has its own.
  // Registered on every screen state so that Space/Enter never presses a clicked header button (claimShortcutKey).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!claimShortcutKey(e) || loading || sessionDone || !current) return;
      const answered = lastResult !== null;
      if ((isMock || studyMode === "quiz") && !answered) {
        const idx = optionIndexForKey(e.key);
        if (idx !== null && idx < current.options.length) {
          e.preventDefault();
          chooseOption(idx);
        }
      } else if (!isMock && studyMode === "flashcard" && !showAnswer) {
        if (isFlipKey(e.key)) {
          e.preventDefault();
          setShowAnswer(true);
        }
      } else if (!answered) {
        const quality = RATING_KEYS[e.key];
        if (quality) {
          e.preventDefault();
          handleSubmitQuality(quality);
        }
      } else if (isNextKey(e.key)) {
        e.preventDefault();
        handleNext();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const sessionXp = answers.reduce((sum, a) => sum + a.xp, 0);

  return (
    <div className="space-y-8">
      {/* Header + Controls */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-secondary-container text-on-secondary-container text-xs font-bold uppercase tracking-wider mb-3">
            <span className="material-symbols-outlined text-sm">schedule</span>
            {dueCount > 0 ? `${dueCount} câu đến hạn ôn tập` : "Đã ôn hết lịch hôm nay"}
          </span>
          <h2 className="font-headline font-extrabold text-3xl md:text-4xl text-on-surface dark:text-white tracking-tight">
            Phiên học tập thông minh
          </h2>
          <p className="text-sm text-on-surface-variant dark:text-slate-400 mt-1">
            Thuật toán lặp lại ngắt quãng SM-2 tự động lên lịch ôn lại đúng lúc bạn sắp quên.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={isMock}
            onClick={() => setStudyMode("flashcard")}
            className={`px-4 py-2 rounded-full text-sm font-bold transition-all ${
              studyMode === "flashcard"
                ? "hero-gradient text-white shadow-md shadow-primary/20"
                : "bg-surface-low dark:bg-slate-800 text-on-surface dark:text-slate-200"
            }`}
          >
            Flashcard
          </button>
          <button
            type="button"
            onClick={() => setStudyMode("quiz")}
            className={`px-4 py-2 rounded-full text-sm font-bold transition-all ${
              studyMode === "quiz"
                ? "hero-gradient text-white shadow-md shadow-primary/20"
                : "bg-surface-low dark:bg-slate-800 text-on-surface dark:text-slate-200"
            }`}
          >
            Trắc nghiệm
          </button>
          <button
            type="button"
            onClick={() => setQueueFilter(queueFilter === "due" ? "all" : "due")}
            className="px-4 py-2 rounded-full text-sm font-bold bg-secondary-container text-on-secondary-container"
          >
            {queueFilter === "weak" ? "Đang ôn câu sai" : queueFilter === "due" ? "Ưu tiên đến hạn" : "Ôn tất cả"}
          </button>
        </div>
      </section>

      {/* Category Filter Pills */}
      <section className="flex gap-2 overflow-x-auto pb-1">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => selectCategory(cat)}
            className={`shrink-0 px-4 py-2 rounded-full text-xs font-bold transition-all ${
              category === cat
                ? "bg-primary text-white"
                : "bg-surface-low dark:bg-slate-800 text-on-surface-variant dark:text-slate-300 hover:bg-surface-container"
            }`}
          >
            {cat === "All" ? "Tất cả chủ đề" : cat}
          </button>
        ))}
      </section>

      {category === SPRINT_CATEGORY && <><VinuniSprint day={sprintDay} onSelect={selectSprintDay} />
        <button type="button" className="rounded-full bg-secondary-container text-on-secondary-container px-4 py-2 text-sm font-bold" onClick={() => { setQueueFilter(queueFilter === "weak" ? "all" : "weak"); setStudyMode("quiz"); }}>{queueFilter === "weak" ? "Quay lại học toàn bộ" : "Ôn câu từng sai trong ngày"}</button></>}

      {/* Main Card Area */}
      {loading ? (
        <div className="bg-surface-low dark:bg-slate-800 rounded-3xl p-10 text-center">
          <p className="font-semibold text-on-surface-variant dark:text-slate-300">
            Đang tải hàng đợi câu hỏi...
          </p>
        </div>
      ) : queue.length === 0 ? (
        <div className="bg-surface-low dark:bg-slate-800 rounded-3xl p-10 text-center space-y-4">
          <span className="material-symbols-outlined text-5xl text-primary">auto_stories</span>
          <h3 className="font-headline font-bold text-xl">{queueFilter === "weak" ? "Chưa có câu từng sai trong ngày" : "Chưa có câu hỏi ở chủ đề này"}</h3>
          <p className="text-sm text-on-surface-variant dark:text-slate-400">
            Thêm một gói câu hỏi có sẵn, hoặc để AI tạo câu hỏi từ ghi chú hay code của bạn.
          </p>
          <div className="flex justify-center gap-3 flex-wrap">
            {onOpenLibrary && (
              <button
                type="button"
                onClick={onOpenLibrary}
                className="hero-gradient text-white px-6 py-3 rounded-full font-bold shadow-lg"
              >
                Thêm gói câu hỏi
              </button>
            )}
            <button
              type="button"
              onClick={onGoAnalyze}
              className="bg-secondary-container text-on-secondary-container px-6 py-3 rounded-full font-bold"
            >
              Tạo câu hỏi bằng AI
            </button>
          </div>
        </div>
      ) : sessionDone ? (
        <SessionSummary
          summary={summarizeSession(answers, (finishedAt - startedAt) / 1000)}
          goal={goal}
          sprintMock={isMock}
          onRestart={() => void loadQueue()}
          onGoAnalyze={onGoAnalyze}
        />
      ) : (
        <div className="space-y-5">
          {/* Progress Bar ("The Laravel Pulse") */}
          <div className="bg-surface-low dark:bg-slate-800 rounded-2xl p-4">
            <div className="flex justify-between items-center text-xs font-bold text-on-surface-variant dark:text-slate-300 mb-2">
              <span>
                Câu {index + 1} / {queue.length}
                {isFallback ? " · Luyện tập tự do" : ""}
              </span>
              <span className="text-primary">{isMock ? "Kết quả ở cuối đề" : `+${sessionXp} XP phiên này`}</span>
            </div>
            <div className="h-2.5 bg-surface-highest dark:bg-slate-700 rounded-full overflow-hidden">
              <div
                className="h-full bg-primary rounded-full transition-all duration-300 relative"
                style={{ width: `${Math.round(((index + 1) / queue.length) * 100)}%` }}
              >
                <div className="absolute right-0 top-0 bottom-0 w-2 bg-white/50 blur-[2px]" />
              </div>
            </div>
          </div>

          {submitError && (
            <div
              role="alert"
              className="rounded-2xl bg-rose-100 dark:bg-rose-900/40 text-rose-900 dark:text-rose-200 px-4 py-3 text-sm font-semibold flex flex-wrap items-center justify-center gap-3 text-center"
            >
              <span>{submitError}</span>
              {canSkipCard && (
                <button
                  type="button"
                  onClick={handleNext}
                  className="px-3 py-1 rounded-full bg-rose-900/10 dark:bg-rose-200/20 hover:bg-rose-900/20 font-bold text-xs underline"
                >
                  Sang câu tiếp
                </button>
              )}
            </div>
          )}

          <StudyCard
            question={current}
            studyMode={isMock ? "quiz" : studyMode}
            deferFeedback={isMock}
            showAnswer={showAnswer}
            selectedOpt={selectedOpt}
            lastResult={lastResult}
            submitting={submitting}
            isLast={index + 1 >= queue.length}
            onFlip={() => setShowAnswer(true)}
            onChoose={chooseOption}
            onRate={handleSubmitQuality}
            onNext={handleNext}
          />
        </div>
      )}
    </div>
  );
};
