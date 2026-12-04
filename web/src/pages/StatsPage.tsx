import React, { useEffect, useState } from "react";
import { api } from "../api/client";
import type { StatsOverview, UserProfile } from "../types";

interface StatsPageProps {
  user: UserProfile;
  onStartDueReview: () => void;
}

export const StatsPage: React.FC<StatsPageProps> = ({ user, onStartDueReview }) => {
  const [stats, setStats] = useState<StatsOverview | null>(null);

  useEffect(() => {
    void api.getStatsOverview().then(setStats);
  }, [user.xp, user.vault_count]);

  if (!stats) {
    return (
      <div className="bg-surface-low dark:bg-slate-800 rounded-3xl p-10 text-center">
        Đang tải thống kê học tập...
      </div>
    );
  }

  const maxReviews = Math.max(1, ...stats.weekly_activity.map((d) => d.reviews));
  const dailyPercent = Math.min(100, Math.round((stats.today_reviews / Math.max(1, stats.daily_goal)) * 100));

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-headline font-extrabold text-3xl text-on-surface dark:text-white">
          Thống kê & Lịch ôn tập
        </h2>
        <p className="text-sm text-on-surface-variant dark:text-slate-400 mt-1">
          Theo dõi tiến độ làm chủ kiến thức và lịch nhắc ôn tập theo thuật toán SM-2.
        </p>
      </div>

      {/* Top Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Độ chính xác", value: `${stats.accuracy_rate}%`, icon: "verified" },
          { label: "Đã thành thạo", value: `${stats.mastered_count}/${stats.total_questions}`, icon: "task_alt" },
          { label: "Cần ôn hôm nay", value: String(stats.due_now_count), icon: "schedule" },
          { label: "Mục tiêu ngày", value: `${stats.today_reviews}/${stats.daily_goal}`, icon: "flag" },
        ].map((card) => (
          <div
            key={card.label}
            className="bg-surface-low dark:bg-slate-800 rounded-3xl p-5 flex flex-col gap-2"
          >
            <span className="material-symbols-outlined text-primary">{card.icon}</span>
            <span className="font-headline font-black text-2xl text-on-surface dark:text-white">
              {card.value}
            </span>
            <span className="text-xs font-bold text-on-surface-variant dark:text-slate-400 uppercase tracking-wider">
              {card.label}
            </span>
          </div>
        ))}
      </div>

      {/* Daily Goal + 7-day Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-surface-lowest dark:bg-slate-800 rounded-[2rem] p-6 craft-shadow space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-headline font-bold text-lg">Mục tiêu hôm nay</h3>
            <span className="text-xs font-bold text-primary">{dailyPercent}%</span>
          </div>
          <div className="h-3 bg-surface-highest dark:bg-slate-700 rounded-full overflow-hidden">
            <div
              className="h-full bg-primary rounded-full transition-all"
              style={{ width: `${dailyPercent}%` }}
            />
          </div>
          <p className="text-sm text-on-surface-variant dark:text-slate-300">
            Nhắc học hằng ngày lúc <strong>{stats.reminder_time}</strong> (
            {stats.reminder_enabled ? "Đang bật" : "Đang tắt"}).
          </p>
          <button
            type="button"
            onClick={onStartDueReview}
            className="w-full py-3 rounded-full hero-gradient text-white font-bold text-sm shadow-md"
          >
            Ôn ngay {stats.due_now_count} câu đến hạn
          </button>
        </div>

        <div className="lg:col-span-7 bg-surface-lowest dark:bg-slate-800 rounded-[2rem] p-6 craft-shadow space-y-4">
          <h3 className="font-headline font-bold text-lg">Hoạt động 7 ngày gần nhất</h3>
          <div className="grid grid-cols-7 gap-3 items-end h-40 pt-4">
            {stats.weekly_activity.map((day) => {
              const barPct = Math.max(8, Math.round((day.reviews / maxReviews) * 100));
              return (
                <div key={day.date} className="flex flex-col items-center gap-2 h-full justify-end">
                  <span className="text-[11px] font-bold text-primary">{day.reviews}</span>
                  <div className="w-full max-w-[34px] flex-1 flex items-end">
                    <div
                      className="w-full rounded-t-xl hero-gradient transition-all"
                      style={{ height: `${barPct}%` }}
                    />
                  </div>
                  <span className="text-xs font-semibold text-on-surface-variant dark:text-slate-400">
                    {day.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Spaced Repetition Schedule + Topic Mastery */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-surface-low dark:bg-slate-800 rounded-[2rem] p-6 space-y-4">
          <h3 className="font-headline font-bold text-lg">Lịch ôn tập 5 ngày tới</h3>
          <div className="space-y-3">
            {stats.schedule_days.map((day) => (
              <div
                key={day.date}
                className="flex items-center justify-between p-4 rounded-2xl bg-surface-lowest dark:bg-slate-900"
              >
                <div>
                  <p className="font-bold text-sm text-on-surface dark:text-white">{day.label}</p>
                  <p className="text-xs text-on-surface-variant dark:text-slate-400">{day.date}</p>
                </div>
                <span className="px-3.5 py-1 rounded-full bg-secondary-container text-on-secondary-container text-xs font-extrabold">
                  {day.due_count} câu hỏi
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-surface-low dark:bg-slate-800 rounded-[2rem] p-6 space-y-4">
          <h3 className="font-headline font-bold text-lg">Tiến độ theo chủ đề</h3>
          <div className="space-y-3">
            {stats.topic_breakdown.map((topic) => {
              const pct = topic.total ? Math.round((topic.mastered / topic.total) * 100) : 0;
              return (
                <div
                  key={topic.category}
                  className="p-4 rounded-2xl bg-surface-lowest dark:bg-slate-900 space-y-2"
                >
                  <div className="flex justify-between text-sm font-bold">
                    <span>{topic.category}</span>
                    <span className="text-primary">
                      {topic.mastered}/{topic.total} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 bg-surface-highest dark:bg-slate-700 rounded-full overflow-hidden">
                    <div className="h-full bg-secondary rounded-full" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Badges Showcase */}
      <div className="bg-surface-low dark:bg-slate-800 rounded-[2rem] p-6 space-y-4">
        <h3 className="font-headline font-bold text-lg">
          Bộ sưu tập Huy chương ({user.badges_unlocked}/{user.badges.length})
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {user.badges.map((badge) => (
            <div
              key={badge.code}
              className={`p-4 rounded-2xl flex items-center gap-3 ${
                badge.unlocked
                  ? "bg-surface-lowest dark:bg-slate-900"
                  : "bg-surface-container/40 dark:bg-slate-900/40 opacity-60"
              }`}
            >
              <div
                className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 ${
                  badge.unlocked
                    ? "hero-gradient text-white"
                    : "bg-surface-highest dark:bg-slate-700 text-on-surface-variant"
                }`}
              >
                <span className="material-symbols-outlined material-symbols-filled">
                  {badge.icon}
                </span>
              </div>
              <div>
                <p className="font-bold text-sm">{badge.name}</p>
                <p className="text-xs text-on-surface-variant dark:text-slate-400">
                  {badge.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
