import React, { useEffect, useState } from "react";
import type { GoalProgress, SessionSummaryData } from "../learn/sessionSummary";
import { claimShortcutKey, isFlipKey, isNextKey } from "../learn/shortcuts";

interface SessionSummaryProps {
  summary: SessionSummaryData;
  /** Null while /api/stats/overview loads or when it failed: the goal row is then left out. */
  goal: GoalProgress | null;
  sprintMock?: boolean;
  onRestart: () => void;
  onGoAnalyze: () => void;
}

/** Review of the wrong cards happens in the browser only: flip, read, next. No grading, XP or SM-2 change. */
const WrongCardReview: React.FC<{ summary: SessionSummaryData; onExit: () => void }> = ({ summary, onExit }) => {
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const card = summary.wrong[index];
  const last = index + 1 >= summary.wrong.length;
  const selected = summary.wrongSelections[card.id];
  const [sourceLabel, sourceUrl] = (card.source_excerpt || "").split("\n");

  const next = () => {
    if (last) {
      onExit();
      return;
    }
    setIndex((i) => i + 1);
    setFlipped(false);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!claimShortcutKey(e)) return;
      if (e.key === "Escape") onExit();
      else if (!flipped && isFlipKey(e.key)) {
        e.preventDefault();
        setFlipped(true);
      } else if (flipped && isNextKey(e.key)) {
        e.preventDefault();
        next();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <div className="space-y-4" data-testid="wrong-review">
      <div className="flex items-center justify-between rounded-2xl bg-secondary-container text-on-secondary-container px-5 py-3 text-sm font-bold">
        <span>
          Ôn lại câu sai {index + 1}/{summary.wrong.length} · không tính XP
        </span>
        <button type="button" onClick={onExit} className="font-extrabold underline">
          Thoát
        </button>
      </div>
      <div className="bg-surface-lowest dark:bg-slate-800 rounded-[2rem] p-6 md:p-8 craft-shadow space-y-5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="px-3 py-1 rounded-full bg-surface-container text-primary text-xs font-bold uppercase tracking-wider">
            {card.category}
          </span>
          <span className="px-3 py-1 rounded-full bg-secondary-container text-on-secondary-container text-xs font-bold">
            {card.topic_tag}
          </span>
        </div>
        <h3 className="font-headline font-bold text-2xl text-on-surface dark:text-white leading-snug">{card.question}</h3>
        {card.code_snippet && (
          <pre className="bg-surface-low dark:bg-slate-900 rounded-2xl p-4 overflow-x-auto font-mono text-xs md:text-sm">
            <code>{card.code_snippet}</code>
          </pre>
        )}
        {card.hint && (
          <div className="bg-surface-low dark:bg-slate-900/60 rounded-xl p-4 flex items-start gap-3">
            <span className="material-symbols-outlined text-primary text-lg mt-0.5">lightbulb</span>
            <p className="text-sm text-on-surface-variant dark:text-slate-300 italic">Gợi ý: {card.hint}</p>
          </div>
        )}
        {flipped ? (
          <>
            <div className="bg-surface-container/60 dark:bg-slate-900 rounded-2xl p-5 space-y-2">
              <span className="text-xs font-extrabold uppercase tracking-wider text-primary">Đáp án chuẩn</span>
              <p className="text-sm md:text-base leading-relaxed">{card.answer}</p>
              {selected !== undefined && <p className="text-sm">Bạn chọn: <strong>{card.options[selected]}</strong> · Đáp án: <strong>{card.options[card.correct_index]}</strong></p>}
              {sourceLabel && <div className="text-xs"><p>{sourceLabel}</p>{sourceUrl && /^https:\/\/(developers\.google\.com|docs\.python\.org|openstax\.org)\//.test(sourceUrl) && <a href={sourceUrl} target="_blank" rel="noopener noreferrer" className="text-primary underline">Mở tài liệu</a>}</div>}
            </div>
            <button
              type="button"
              onClick={next}
              className="w-full py-4 rounded-full hero-gradient text-white font-bold shadow-lg"
            >
              {last ? "Xong, về tổng kết" : "Câu sai tiếp theo →"}
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => setFlipped(true)}
            className="w-full py-4 rounded-full hero-gradient text-white font-bold shadow-lg"
          >
            Lật xem đáp án
          </button>
        )}
        <p className="hidden md:block text-center text-xs text-on-surface-variant dark:text-slate-400">
          Phím tắt: <kbd className="font-bold">Space</kbd> lật thẻ · <kbd className="font-bold">Enter</kbd> câu tiếp ·{" "}
          <kbd className="font-bold">Esc</kbd> thoát
        </p>
      </div>
    </div>
  );
};

export const SessionSummary: React.FC<SessionSummaryProps> = ({ summary, goal, sprintMock, onRestart, onGoAnalyze }) => {
  const [reviewing, setReviewing] = useState(false);

  if (reviewing && summary.wrong.length > 0) {
    return <WrongCardReview summary={summary} onExit={() => setReviewing(false)} />;
  }

  const stats = [
    { label: "Đúng", value: `${summary.correct}/${summary.total}` },
    { label: "Chính xác", value: `${summary.accuracy}%` },
    { label: "XP nhận được", value: `+${summary.xp}` },
    { label: "Thời gian", value: summary.duration },
  ];

  return (
    <div className="bg-surface-lowest dark:bg-slate-800 rounded-[2rem] p-8 md:p-10 craft-shadow space-y-6" data-testid="session-summary">
      <div className="text-center space-y-3">
        <div className="w-20 h-20 mx-auto rounded-full hero-gradient flex items-center justify-center text-white shadow-xl">
          <span className="material-symbols-outlined text-4xl material-symbols-filled">workspace_premium</span>
        </div>
        <h3 className="font-headline font-extrabold text-3xl text-on-surface dark:text-white">{summary.headline}</h3>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {stats.map((s) => (
          <div key={s.label} className="bg-surface-low dark:bg-slate-900/60 rounded-2xl p-4 text-center">
            <p className="font-headline font-extrabold text-xl text-on-surface dark:text-white">{s.value}</p>
            <p className="text-xs font-bold text-on-surface-variant dark:text-slate-400 mt-1">{s.label}</p>
          </div>
        ))}
      </div>

      {sprintMock && <p className="text-center font-bold text-sm">{summary.total !== 40 ? "Chưa hoàn thành đủ 40 câu." : summary.correct >= 32 ? "Đạt mục tiêu luyện 32/40." : "Chưa đạt mục tiêu luyện 32/40. Ôn nhóm sai và thử lại."} Không phải điểm chuẩn VinUni.</p>}
      {goal && (
        <div className="bg-surface-low dark:bg-slate-900/60 rounded-2xl p-5 space-y-2">
          <div className="flex justify-between text-sm font-bold">
            <span>Mục tiêu hôm nay</span>
            <span className="text-primary">
              {goal.done}/{goal.target} câu
            </span>
          </div>
          <div className="h-2.5 bg-surface-highest dark:bg-slate-700 rounded-full overflow-hidden">
            <div className="h-full hero-gradient rounded-full" style={{ width: `${goal.percent}%` }} />
          </div>
          <p className="text-xs text-on-surface-variant dark:text-slate-400">
            {goal.met ? "Đã đạt mục tiêu hôm nay. Giữ vững chuỗi ngày học nhé!" : `Còn ${goal.remaining} câu nữa là đạt mục tiêu.`}
          </p>
        </div>
      )}

      {summary.wrong.length > 0 && (
        <div className="space-y-3">
          <p className="text-sm font-bold">Câu cần xem lại</p>
          <ul className="space-y-1.5 text-sm text-on-surface-variant dark:text-slate-300 list-disc pl-5">
            {summary.wrong.map((q) => (
              <li key={q.id} className="line-clamp-2">
                {q.question}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex justify-center gap-3 flex-wrap">
        {summary.wrong.length > 0 && (
          <button
            type="button"
            onClick={() => setReviewing(true)}
            className="bg-secondary-container text-on-secondary-container px-7 py-3.5 rounded-full font-bold"
          >
            Ôn lại {summary.wrong.length} câu sai
          </button>
        )}
        <button
          type="button"
          onClick={onRestart}
          className="hero-gradient text-white px-7 py-3.5 rounded-full font-bold shadow-lg hover:scale-[1.02] transition-transform"
        >
          Học thêm lượt mới
        </button>
        <button
          type="button"
          onClick={onGoAnalyze}
          className="bg-surface-low dark:bg-slate-900/60 px-7 py-3.5 rounded-full font-bold"
        >
          Nạp thêm kiến thức
        </button>
      </div>
    </div>
  );
};
