import React, { useEffect, useState } from "react";

export const SPRINT_CATEGORY = "AI Thực chiến";
export const SPRINT_DAYS = [
  { day: "22/12", name: "AI và chỉ số", goal: "Phân biệt TP/FP/FN, Precision, Recall; sau đó học F1." },
  { day: "23/12", name: "Python và dữ liệu", goal: "Đọc if/for/list/dict; tự lọc và nhóm dữ liệu trước khi xem đáp án." },
  { day: "24/12", name: "Xác suất, logic, tình huống", goal: "Luyện suy luận và trả lời theo khung kiểm tra → xử lý → đo lại." },
  { day: "25/12", name: "Luyện đề tổng hợp", goal: "Bấm giờ 45 phút, làm trước khi xem lời giải; ôn lại các câu sai." },
] as const;
export type SprintDay = (typeof SPRINT_DAYS)[number]["day"];

export function VinuniSprint({ day, onSelect }: { day: SprintDay; onSelect: (day: SprintDay) => void }) {
  return (
    <section className="bg-surface-low dark:bg-slate-800 p-5 rounded-3xl space-y-3" aria-label="Lộ trình VinUni">
      <div>
        <h3 className="font-headline font-extrabold text-lg">Ôn cấp tốc tới 26/12/2026</h3>
        <p className="text-sm text-on-surface-variant dark:text-slate-300">
          10 câu/buổi · 60–90 phút · mục tiêu luyện ít nhất 8/10, không phải điểm chuẩn chính thức.
        </p>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {SPRINT_DAYS.map((item) => (
          <button key={item.day} type="button" aria-pressed={day === item.day}
            onClick={() => onSelect(item.day)}
            className={`p-3 rounded-xl text-left font-bold text-sm ${day === item.day ? "bg-primary text-white" : "bg-surface-container dark:bg-slate-700"}`}>
            {item.day} · {item.name}
          </button>
        ))}
      </div>
      <p className="text-sm">{SPRINT_DAYS.find((item) => item.day === day)?.goal}</p>
      {day === "25/12" && <PracticeTimer />}
      <p className="text-xs text-on-surface-variant dark:text-slate-300">
        Nếu có 30 phút: 10 phút đọc, 15 phút tự làm, 5 phút chữa. Câu hỏi tự soạn, không phải đề thi thật.
        Ngày 26 chỉ ôn lỗi, kiểm tra ca thi và giấy tờ.
      </p>
    </section>
  );
}


function PracticeTimer() {
  const [deadline, setDeadline] = useState<number | null>(null);
  const [seconds, setSeconds] = useState(45 * 60);
  useEffect(() => {
    if (deadline === null) return;
    const tick = () => {
      const left = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setSeconds(left);
      if (!left) setDeadline(null);
    };
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [deadline]);
  const time = [Math.floor(seconds / 60), seconds % 60].map((n) => String(n).padStart(2, "0")).join(":");
  return (
    <div className="flex flex-wrap items-center gap-3 bg-surface-container dark:bg-slate-700 rounded-xl p-3">
      <strong className="tabular-nums text-xl">{time}</strong>
      {deadline === null && seconds > 0 && <button type="button" className="underline text-sm font-bold" onClick={() => setDeadline(Date.now() + 45 * 60 * 1000)}>Bắt đầu 45 phút</button>}
      <button type="button" className="underline text-sm font-bold" onClick={() => { setDeadline(null); setSeconds(45 * 60); }}>Đặt lại</button>
      <span className="text-xs">{seconds === 0 ? "Hết giờ: chuyển sang chữa lỗi." : "Luyện có phản hồi từng câu; không phải bài thi chính thức."}</span>
    </div>
  );
}
