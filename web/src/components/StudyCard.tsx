import React, { useState } from "react";
import { SPRINT_CATEGORY } from "./VinuniSprint";
import type { QuestionItem, StudyAnswerResponse } from "../types";

interface StudyCardProps {
  question: QuestionItem;
  studyMode: "flashcard" | "quiz";
  showAnswer: boolean;
  deferFeedback?: boolean;
  selectedOpt: number | null;
  lastResult: StudyAnswerResponse | null;
  submitting: boolean;
  isLast: boolean;
  onFlip: () => void;
  onChoose: (optionIndex: number) => void;
  onRate: (quality: number) => void;
  onNext: () => void;
}

/** The card being studied on the Learn page: question, quiz options or flashcard flip, answer and SM-2 rating. */
export const StudyCard: React.FC<StudyCardProps> = ({
  question,
  studyMode,
  showAnswer,
  deferFeedback = false,
  selectedOpt,
  lastResult,
  submitting,
  isLast,
  onFlip,
  onChoose,
  onRate,
  onNext,
}) => {
  const [hintFor, setHintFor] = useState<number | null>(null);
  const sprint = question.category === SPRINT_CATEGORY;
  const [sourceLabel, sourceUrl] = (question.source_excerpt || "").split("\n");
  return (
  <div className="bg-surface-lowest dark:bg-slate-800 rounded-[2rem] p-6 md:p-8 craft-shadow space-y-6">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex items-center gap-2">
        <span className="px-3 py-1 rounded-full bg-surface-container text-primary text-xs font-bold uppercase tracking-wider">
          {question.category}
        </span>
        <span className="px-3 py-1 rounded-full bg-secondary-container text-on-secondary-container text-xs font-bold">
          {question.topic_tag}
        </span>
      </div>
      <span className="text-xs font-semibold text-on-surface-variant dark:text-slate-400">
        Độ khó: {question.difficulty}
      </span>
    </div>

    <h3 className="font-headline font-bold text-2xl text-on-surface dark:text-white leading-snug">
      {question.question}
    </h3>

    {question.code_snippet && (
      <pre className="bg-surface-low dark:bg-slate-900 rounded-2xl p-4 overflow-x-auto font-mono text-xs md:text-sm text-on-surface dark:text-indigo-200">
        <code>{question.code_snippet}</code>
      </pre>
    )}

    {question.hint && sprint && !showAnswer && hintFor !== question.id && (
      <button type="button" onClick={() => setHintFor(question.id)} className="text-sm font-bold text-primary underline">Hiện gợi ý</button>
    )}
    {question.hint && (!sprint || hintFor === question.id) && (
      <div className="bg-surface-low dark:bg-slate-900/60 rounded-xl p-4 flex items-start gap-3">
        <span className="material-symbols-outlined text-primary text-lg mt-0.5">
          lightbulb
        </span>
        <p className="text-sm text-on-surface-variant dark:text-slate-300 italic">
          Gợi ý: {question.hint}
        </p>
      </div>
    )}

    {/* Mode: Quiz vs Flashcard */}
    {studyMode === "quiz" ? (
      <div className="space-y-3">
        {question.options.map((opt, idx) => {
          const answered = lastResult !== null;
          const isCorrectOpt = idx === question.correct_index;
          const isChosen = selectedOpt === idx;
          let btnStyle =
            "bg-surface-low dark:bg-slate-900/60 text-on-surface dark:text-slate-100 hover:bg-surface-container";
          if (answered && deferFeedback && isChosen) {
            btnStyle = "bg-secondary-container text-on-secondary-container";
          } else if (answered && !deferFeedback) {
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
              onClick={() => onChoose(idx)}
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
        onClick={onFlip}
        className="w-full py-4 rounded-full hero-gradient text-white font-bold text-base shadow-lg hover:scale-[1.01] transition-transform"
      >
        Lật xem đáp án chi tiết
      </button>
    ) : null}

    {/* Answer & SM-2 Rating Controls */}
    {deferFeedback && lastResult && <button type="button" onClick={onNext} className="w-full py-4 rounded-full hero-gradient text-white font-bold">{isLast ? "Nộp đề và xem kết quả" : "Đã lưu · Câu tiếp theo"}</button>}
    {showAnswer && !deferFeedback && (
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
            {question.answer}
          </p>
          {sprint && selectedOpt !== null && lastResult && (
            <p className="text-sm">Bạn chọn: <strong>{question.options[selectedOpt]}</strong> · Đáp án: <strong>{question.options[question.correct_index]}</strong></p>
          )}
          {sprint && sourceLabel && (
            <div className="text-xs text-on-surface-variant dark:text-slate-300 border-t border-slate-400/20 pt-2">
              <p>{sourceLabel}</p>
              {sourceUrl && /^https:\/\/(developers\.google\.com|docs\.python\.org|openstax\.org)\//.test(sourceUrl) && (
                <a href={sourceUrl} target="_blank" rel="noopener noreferrer" className="text-primary dark:text-indigo-300 font-bold underline">Mở đúng mục tài liệu</a>
              )}
            </div>
          )}
        </div>

        {lastResult === null ? (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {[
              { label: "Quên rồi", sub: "10 phút", q: 1, cls: "bg-rose-100 text-rose-900" },
              { label: "Hơi khó", sub: "12 giờ", q: 3, cls: "bg-amber-100 text-amber-900" },
              { label: "Nhớ ổn", sub: "1-6 ngày", q: 4, cls: "bg-secondary-container text-on-secondary-container" },
              { label: "Quá dễ", sub: "+30 XP", q: 5, cls: "hero-gradient text-white" },
            ].map((btn, i) => (
              <button
                key={btn.q}
                type="button"
                disabled={submitting}
                onClick={() => onRate(btn.q)}
                className={`p-3 rounded-2xl font-bold text-center transition-transform active:scale-95 ${btn.cls}`}
              >
                <div className="text-sm">
                  <kbd className="hidden md:inline-block mr-1.5 px-1.5 rounded bg-white/60 text-[10px] align-middle">{i + 1}</kbd>
                  {btn.label}
                </div>
                <div className="text-[11px] opacity-80">{btn.sub}</div>
              </button>
            ))}
          </div>
        ) : (
          <button
            type="button"
            onClick={onNext}
            className="w-full py-4 rounded-full hero-gradient text-white font-bold text-base shadow-lg hover:scale-[1.01] transition-transform"
          >
            {isLast ? "Xem tổng kết phiên học" : "Câu tiếp theo →"}
          </button>
        )}
      </div>
    )}

    <p className="hidden md:block text-center text-xs text-on-surface-variant dark:text-slate-400" data-testid="shortcut-hint">
      Phím tắt:{" "}
      {studyMode === "quiz" ? (
        <>
          <kbd className="font-bold">1–4</kbd> hoặc <kbd className="font-bold">A–D</kbd> chọn đáp án
        </>
      ) : (
        <>
          <kbd className="font-bold">Space</kbd> lật thẻ · <kbd className="font-bold">1–4</kbd> chấm điểm
        </>
      )}{" "}
      · <kbd className="font-bold">Enter</kbd> câu tiếp
    </p>
  </div>
);
};
