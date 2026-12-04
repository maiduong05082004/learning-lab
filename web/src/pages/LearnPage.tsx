import React, { useCallback, useEffect, useState } from "react";
import { api } from "../api/client";
import type { QuestionItem, StudyAnswerResponse } from "../types";

interface LearnPageProps {
  onStudyProgress: () => void;
  onGoAnalyze: () => void;
}

const CATEGORIES = [
  "All",
  "SOLID Principles",
  "PHP Basics",
  "Laravel Advanced",
  "Database & SQL",
  "OOP & Design Patterns",
  "Custom Notes",
];

export const LearnPage: React.FC<LearnPageProps> = ({ onStudyProgress, onGoAnalyze }) => {
  const [studyMode, setStudyMode] = useState<"flashcard" | "quiz">("flashcard");
  const [queueFilter, setQueueFilter] = useState<"due" | "all">("due");
  const [category, setCategory] = useState<string>("All");
  const [queue, setQueue] = useState<QuestionItem[]>([]);
  const [dueCount, setDueCount] = useState<number>(0);
  const [isFallback, setIsFallback] = useState<boolean>(false);
  const [index, setIndex] = useState<number>(0);
  const [showAnswer, setShowAnswer] = useState<boolean>(false);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [lastResult, setLastResult] = useState<StudyAnswerResponse | null>(null);
  const [sessionStats, setSessionStats] = useState({ total: 0, correct: 0, xp: 0 });
  const [sessionDone, setSessionDone] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [startedAt, setStartedAt] = useState<number>(() => Date.now());

  const loadQueue = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getStudyQueue({ mode: queueFilter, category, limit: 10 });
      setQueue(res.items);
      setDueCount(res.due_count);
      setIsFallback(res.is_fallback_practice);
      setIndex(0);
      setShowAnswer(false);
      setSelectedOpt(null);
      setLastResult(null);
      setSessionDone(false);
      setSessionStats({ total: 0, correct: 0, xp: 0 });
      setStartedAt(Date.now());
    } finally {
      setLoading(false);
    }
  }, [queueFilter, category]);

  useEffect(() => {
    void loadQueue();
  }, [loadQueue]);

  const current = queue[index];

  const handleSubmitQuality = async (quality: number, optIdx?: number) => {
    if (!current || submitting) return;
    setSubmitting(true);
    try {
      const res = await api.submitAnswer({
        question_id: current.id,
        quality,
        selected_option_index: optIdx,
        mode: queueFilter === "due" ? "due_review" : studyMode,
      });
      setLastResult(res);
      setShowAnswer(true);
      const nextStats = {
        total: sessionStats.total + 1,
        correct: sessionStats.correct + (res.is_correct ? 1 : 0),
        xp: sessionStats.xp + res.xp_earned,
      };
      setSessionStats(nextStats);
      onStudyProgress();

      // Auto record session when finishing last card
      if (index + 1 >= queue.length) {
        const duration = Math.max(5, Math.round((Date.now() - startedAt) / 1000));
        await api.completeSession({
          mode: queueFilter === "due" ? "due_review" : studyMode,
          category,
          total_questions: nextStats.total,
          correct_count: nextStats.correct,
          xp_earned: nextStats.xp,
          duration_seconds: duration,
        });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleNext = () => {
    if (index + 1 >= queue.length) {
      setSessionDone(true);
      return;
    }
    setIndex((prev) => prev + 1);
    setShowAnswer(false);
    setSelectedOpt(null);
    setLastResult(null);
  };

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
            {queueFilter === "due" ? "Ưu tiên đến hạn" : "Ôn tất cả"}
          </button>
        </div>
      </section>

      {/* Category Filter Pills */}
      <section className="flex gap-2 overflow-x-auto pb-1">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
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
          <h3 className="font-headline font-bold text-xl">Chưa có câu hỏi ở chủ đề này</h3>
          <p className="text-sm text-on-surface-variant dark:text-slate-400">
            Hãy chuyển sang tab Analyze để AI tạo câu hỏi mới từ ghi chú hoặc code của bạn.
          </p>
          <button
            type="button"
            onClick={onGoAnalyze}
            className="hero-gradient text-white px-6 py-3 rounded-full font-bold shadow-lg"
          >
            Tạo câu hỏi bằng AI
          </button>
        </div>
      ) : sessionDone ? (
        <div className="bg-surface-lowest dark:bg-slate-800 rounded-[2rem] p-8 md:p-10 craft-shadow text-center space-y-6">
          <div className="w-20 h-20 mx-auto rounded-full hero-gradient flex items-center justify-center text-white shadow-xl">
            <span className="material-symbols-outlined text-4xl material-symbols-filled">
              workspace_premium
            </span>
          </div>
          <div>
            <h3 className="font-headline font-extrabold text-3xl text-on-surface dark:text-white">
              Hoàn thành phiên ôn tập!
            </h3>
            <p className="text-on-surface-variant dark:text-slate-300 mt-2">
              Bạn đã trả lời đúng {sessionStats.correct}/{sessionStats.total} câu và nhận thêm{" "}
              <strong className="text-primary">+{sessionStats.xp} XP</strong>.
            </p>
          </div>
          <div className="flex justify-center gap-3 flex-wrap">
            <button
              type="button"
              onClick={() => void loadQueue()}
              className="hero-gradient text-white px-7 py-3.5 rounded-full font-bold shadow-lg hover:scale-[1.02] transition-transform"
            >
              Học thêm lượt mới
            </button>
            <button
              type="button"
              onClick={onGoAnalyze}
              className="bg-secondary-container text-on-secondary-container px-7 py-3.5 rounded-full font-bold"
            >
              Nạp thêm kiến thức
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Progress Bar ("The Laravel Pulse") */}
          <div className="bg-surface-low dark:bg-slate-800 rounded-2xl p-4">
            <div className="flex justify-between items-center text-xs font-bold text-on-surface-variant dark:text-slate-300 mb-2">
              <span>
                Câu {index + 1} / {queue.length}
                {isFallback ? " · Luyện tập tự do" : ""}
              </span>
              <span className="text-primary">+{sessionStats.xp} XP phiên này</span>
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

          {/* Study Card */}
          <div className="bg-surface-lowest dark:bg-slate-800 rounded-[2rem] p-6 md:p-8 craft-shadow space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="px-3 py-1 rounded-full bg-surface-container text-primary text-xs font-bold uppercase tracking-wider">
                  {current.category}
                </span>
                <span className="px-3 py-1 rounded-full bg-secondary-container text-on-secondary-container text-xs font-bold">
                  {current.topic_tag}
                </span>
              </div>
              <span className="text-xs font-semibold text-on-surface-variant dark:text-slate-400">
                Độ khó: {current.difficulty}
              </span>
            </div>

            <h3 className="font-headline font-bold text-2xl text-on-surface dark:text-white leading-snug">
              {current.question}
            </h3>

            {current.code_snippet && (
              <pre className="bg-surface-low dark:bg-slate-900 rounded-2xl p-4 overflow-x-auto font-mono text-xs md:text-sm text-on-surface dark:text-indigo-200">
                <code>{current.code_snippet}</code>
              </pre>
            )}

            {current.hint && (
              <div className="bg-surface-low dark:bg-slate-900/60 rounded-xl p-4 flex items-start gap-3">
                <span className="material-symbols-outlined text-primary text-lg mt-0.5">
                  lightbulb
                </span>
                <p className="text-sm text-on-surface-variant dark:text-slate-300 italic">
                  Gợi ý: {current.hint}
                </p>
              </div>
            )}

            {/* Mode: Quiz vs Flashcard */}
            {studyMode === "quiz" ? (
              <div className="space-y-3">
                {current.options.map((opt, idx) => {
                  const answered = lastResult !== null;
                  const isCorrectOpt = idx === current.correct_index;
                  const isChosen = selectedOpt === idx;
                  let btnStyle =
                    "bg-surface-low dark:bg-slate-900/60 text-on-surface dark:text-slate-100 hover:bg-surface-container";
                  if (answered) {
                    if (isCorrectOpt) {
                      btnStyle = "bg-emerald-100 dark:bg-emerald-900/40 text-emerald-900 dark:text-emerald-200";
                    } else if (isChosen) {
                      btnStyle = "bg-rose-200 dark:bg-rose-900/50 text-rose-900 dark:text-rose-200";
                    }
                  }
                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={answered || submitting}
                      onClick={() => {
                        setSelectedOpt(idx);
                        void handleSubmitQuality(idx === current.correct_index ? 5 : 1, idx);
                      }}
                      className={`w-full text-left p-4 rounded-2xl font-medium transition-all flex items-center gap-3 ${btnStyle}`}
                    >
                      <span className="w-7 h-7 rounded-full bg-white/80 dark:bg-slate-800 text-xs font-extrabold flex items-center justify-center shrink-0">
                        {String.fromCharCode(65 + idx)}
                      </span>
                      <span className="text-sm md:text-base">{opt}</span>
                    </button>
                  );
                })}
              </div>
            ) : !showAnswer ? (
              <button
                type="button"
                onClick={() => setShowAnswer(true)}
                className="w-full py-4 rounded-full hero-gradient text-white font-bold text-base shadow-lg hover:scale-[1.01] transition-transform"
              >
                Lật xem đáp án chi tiết
              </button>
            ) : null}

            {/* Answer & SM-2 Rating Controls */}
            {showAnswer && (
              <div className="space-y-4 pt-2">
                <div className="bg-surface-container/60 dark:bg-slate-900 rounded-2xl p-5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-primary">
                      Đáp án chuẩn
                    </span>
                    {lastResult && (
                      <span className="text-xs font-bold text-secondary dark:text-indigo-300">
                        +{lastResult.xp_earned} XP · Ôn lại sau {lastResult.interval_days} ngày
                      </span>
                    )}
                  </div>
                  <p className="text-sm md:text-base text-on-surface dark:text-slate-100 leading-relaxed">
                    {current.answer}
                  </p>
                </div>

                {lastResult === null ? (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {[
                      { label: "Quên rồi", sub: "10 phút", q: 1, cls: "bg-rose-100 text-rose-900" },
                      { label: "Hơi khó", sub: "12 giờ", q: 3, cls: "bg-amber-100 text-amber-900" },
                      { label: "Nhớ ổn", sub: "1-6 ngày", q: 4, cls: "bg-secondary-container text-on-secondary-container" },
                      { label: "Quá dễ", sub: "+30 XP", q: 5, cls: "hero-gradient text-white" },
                    ].map((btn) => (
                      <button
                        key={btn.q}
                        type="button"
                        disabled={submitting}
                        onClick={() => void handleSubmitQuality(btn.q)}
                        className={`p-3 rounded-2xl font-bold text-center transition-transform active:scale-95 ${btn.cls}`}
                      >
                        <div className="text-sm">{btn.label}</div>
                        <div className="text-[11px] opacity-80">{btn.sub}</div>
                      </button>
                    ))}
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={handleNext}
                    className="w-full py-4 rounded-full hero-gradient text-white font-bold text-base shadow-lg hover:scale-[1.01] transition-transform"
                  >
                    {index + 1 >= queue.length ? "Xem tổng kết phiên học" : "Câu tiếp theo →"}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
