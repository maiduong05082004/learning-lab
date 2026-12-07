import React, { useEffect, useRef, useState } from "react";
import type { ProfileSubView, UserProfile } from "../types";
import { UpgradeGuestCard } from "../components/UpgradeGuestCard";

function getSignOutPromptConfig(isGuest: boolean) {
  if (isGuest) {
    return {
      title: "Tài khoản khách chưa lưu, đăng xuất sẽ mất tiến độ",
      message:
        "Bạn đang dùng tài khoản khách. Nếu đăng xuất hoặc đổi tài khoản ngay bây giờ, toàn bộ XP, chuỗi ngày học và câu hỏi đã tạo sẽ không thể khôi phục. Tài khoản khách sẽ bị xoá khỏi máy chủ.",
      keepProgressLabel: "Tạo tài khoản để giữ",
      confirmLabel: "Vẫn đăng xuất",
      cancelLabel: "Huỷ",
    };
  }
  return {
    title: "Đăng xuất / Đổi tài khoản?",
    message:
      "Phiên đăng nhập hiện tại sẽ kết thúc. Bạn có thể đăng nhập lại bất cứ lúc nào bằng email và mật khẩu.",
    keepProgressLabel: undefined,
    confirmLabel: "Đăng xuất",
    cancelLabel: "Huỷ",
  };
}

interface ProfilePageProps {
  user: UserProfile;
  onOpenSubView: (view: ProfileSubView) => void;
  onGoAnalyze: () => void;
  onLogout: () => void;
  onUpgraded: (token: string, user: UserProfile) => void;
}

export const ProfilePage: React.FC<ProfilePageProps> = ({
  user,
  onOpenSubView,
  onGoAnalyze,
  onLogout,
  onUpgraded,
}) => {
  const upgradeCardRef = useRef<HTMLDivElement>(null);
  const [upgradeOpenSignal, setUpgradeOpenSignal] = useState(0);
  const [showSignOutPrompt, setShowSignOutPrompt] = useState(false);

  const promptConfig = getSignOutPromptConfig(user.is_guest);

  useEffect(() => {
    if (!showSignOutPrompt) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setShowSignOutPrompt(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showSignOutPrompt]);

  const handleKeepProgress = () => {
    setShowSignOutPrompt(false);
    setUpgradeOpenSignal((n) => n + 1);
    requestAnimationFrame(() => {
      upgradeCardRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  };

  const handleConfirmLogout = () => {
    setShowSignOutPrompt(false);
    onLogout();
  };

  const initials =
    user.username
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "LA";

  return (
    <div className="max-w-2xl mx-auto space-y-10">
      {/* Profile Hero Section (from Image 2.html) */}
      <section className="relative mb-12">
        <div className="hero-gradient rounded-[2.5rem] p-8 pb-12 flex flex-col items-center text-on-primary shadow-2xl overflow-hidden relative">
          <div className="relative w-24 h-24 mb-4">
            <div className="absolute -inset-2 rounded-full border-4 border-dashed border-white/30" />
            <div className="w-full h-full rounded-full bg-white/20 backdrop-blur-md border-4 border-white shadow-xl flex items-center justify-center font-headline font-extrabold text-3xl text-white">
              {initials}
            </div>
          </div>
          <h2 className="font-headline font-extrabold text-2xl tracking-tight mb-0.5">
            {user.title}
          </h2>
          <p className="text-xs text-white/85 font-medium mb-3">
            {user.username} · {user.is_guest ? "Tài khoản khách" : user.email}
          </p>
          <div className="bg-white/20 backdrop-blur-md px-4 py-1.5 rounded-full flex items-center gap-2">
            <span className="material-symbols-outlined text-sm material-symbols-filled">
              workspace_premium
            </span>
            <span className="font-bold text-sm">Cấp độ {user.level}</span>
          </div>
        </div>

        {/* Floating Level Progress */}
        <div className="absolute -bottom-6 left-1/2 -translate-x-1/2 w-5/6 glass-card rounded-2xl p-4 craft-shadow">
          <div className="flex justify-between items-end mb-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant dark:text-slate-300">
              Kinh nghiệm
            </span>
            <span className="text-xs font-bold text-primary">
              {user.current_level_xp.toLocaleString()} / {user.next_level_xp.toLocaleString()} XP
            </span>
          </div>
          <div className="h-2.5 bg-surface-highest dark:bg-slate-700 rounded-full overflow-hidden">
            <div
              className="h-full bg-primary rounded-full relative transition-all duration-300"
              style={{ width: `${user.progress_percent}%` }}
            >
              <div className="absolute right-0 top-0 bottom-0 w-2 bg-white/40 blur-[2px]" />
            </div>
          </div>
        </div>
      </section>

      {user.is_guest && (
        <div ref={upgradeCardRef}>
          <UpgradeGuestCard onUpgraded={onUpgraded} openSignal={upgradeOpenSignal} />
        </div>
      )}

      {/* Stats Bento Grid */}
      <section className="grid grid-cols-3 gap-4 pt-2">
        {[
          { icon: "local_fire_department", value: user.streak_days, label: "Streak" },
          { icon: "military_tech", value: user.badges_unlocked, label: "Huy chương" },
          { icon: "task_alt", value: user.completed_count, label: "Hoàn thành" },
        ].map((stat) => (
          <div
            key={stat.label}
            className="bg-surface-low dark:bg-slate-800 rounded-2xl p-4 flex flex-col items-center justify-center text-center"
          >
            <span className="material-symbols-outlined text-primary mb-1 material-symbols-filled">
              {stat.icon}
            </span>
            <span className="text-2xl font-headline font-black text-on-surface dark:text-white">
              {stat.value}
            </span>
            <span className="text-[10px] font-bold text-on-surface-variant dark:text-slate-400 uppercase tracking-tight">
              {stat.label}
            </span>
          </div>
        ))}
      </section>

      {/* Functional Menu List */}
      <nav className="space-y-4">
        <button
          type="button"
          onClick={() => onOpenSubView("vault")}
          className="w-full text-left group flex items-center justify-between p-5 bg-surface-low dark:bg-slate-800 rounded-2xl active:scale-[0.98] transition-all"
        >
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-white dark:bg-slate-900 flex items-center justify-center shadow-sm">
              <span className="material-symbols-outlined text-primary">inventory_2</span>
            </div>
            <div>
              <p className="font-bold text-on-surface dark:text-white leading-tight">
                My Knowledge Vault ({user.vault_count})
              </p>
              <p className="text-xs text-on-surface-variant dark:text-slate-400">
                Kho câu hỏi cá nhân
              </p>
            </div>
          </div>
          <span className="material-symbols-outlined text-outline-variant group-hover:translate-x-1 transition-transform">
            chevron_right
          </span>
        </button>

        <button
          type="button"
          onClick={() => onOpenSubView("library")}
          className="w-full text-left group flex items-center justify-between p-5 bg-surface-low dark:bg-slate-800 rounded-2xl active:scale-[0.98] transition-all"
        >
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-white dark:bg-slate-900 flex items-center justify-center shadow-sm">
              <span className="material-symbols-outlined text-primary">library_books</span>
            </div>
            <div>
              <p className="font-bold text-on-surface dark:text-white leading-tight">Thư viện câu hỏi</p>
              <p className="text-xs text-on-surface-variant dark:text-slate-400">
                Gói câu hỏi soạn sẵn theo chủ đề, thêm vào Vault để học ngay
              </p>
            </div>
          </div>
          <span className="material-symbols-outlined text-outline-variant group-hover:translate-x-1 transition-transform">
            chevron_right
          </span>
        </button>

        {/* IMPORTANT ITEM: ADD KNOWLEDGE */}
        <button
          type="button"
          onClick={onGoAnalyze}
          className="w-full text-left group flex items-center justify-between p-5 bg-primary-container/15 dark:bg-red-950/40 rounded-2xl active:scale-[0.98] transition-all relative overflow-hidden"
        >
          <div className="absolute top-0 right-0">
            <div className="bg-primary text-white text-[10px] font-black px-3 py-1 rounded-bl-xl uppercase tracking-widest">
              Mục quan trọng
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-primary flex items-center justify-center shadow-lg shadow-primary/20">
              <span className="material-symbols-outlined text-white material-symbols-filled">
                add_circle
              </span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <p className="font-bold text-primary-dim dark:text-red-300 leading-tight">
                  Bổ sung câu hỏi học tập
                </p>
                <span className="bg-primary text-white text-[9px] px-1.5 py-0.5 rounded font-black uppercase">
                  NEW
                </span>
              </div>
              <p className="text-xs text-primary-dim/75 dark:text-red-200/80">
                Dán dữ liệu thô để AI xử lý
              </p>
            </div>
          </div>
          <span className="material-symbols-outlined text-primary group-hover:translate-x-1 transition-transform">
            bolt
          </span>
        </button>

        <button
          type="button"
          onClick={() => onOpenSubView("history")}
          className="w-full text-left group flex items-center justify-between p-5 bg-surface-low dark:bg-slate-800 rounded-2xl active:scale-[0.98] transition-all"
        >
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-white dark:bg-slate-900 flex items-center justify-center shadow-sm">
              <span className="material-symbols-outlined text-primary">history</span>
            </div>
            <div>
              <p className="font-bold text-on-surface dark:text-white leading-tight">
                Lịch sử học tập
              </p>
              <p className="text-xs text-on-surface-variant dark:text-slate-400">
                Xem lại quá trình phát triển
              </p>
            </div>
          </div>
          <span className="material-symbols-outlined text-outline-variant group-hover:translate-x-1 transition-transform">
            chevron_right
          </span>
        </button>

        <button
          type="button"
          onClick={() => onOpenSubView("settings")}
          className="w-full text-left group flex items-center justify-between p-5 bg-surface-low dark:bg-slate-800 rounded-2xl active:scale-[0.98] transition-all"
        >
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-white dark:bg-slate-900 flex items-center justify-center shadow-sm">
              <span className="material-symbols-outlined text-primary">manage_accounts</span>
            </div>
            <div>
              <p className="font-bold text-on-surface dark:text-white leading-tight">
                Cài đặt tài khoản & Lịch nhắc
              </p>
              <p className="text-xs text-on-surface-variant dark:text-slate-400">
                Mục tiêu ngày, giờ nhắc học ({user.reminder_time}) và hồ sơ cá nhân
              </p>
            </div>
          </div>
          <span className="material-symbols-outlined text-outline-variant group-hover:translate-x-1 transition-transform">
            chevron_right
          </span>
        </button>
      </nav>

      {/* Switch / Logout Button */}
      <button
        type="button"
        onClick={() => setShowSignOutPrompt(true)}
        className="w-full flex items-center justify-center gap-3 py-4 rounded-2xl bg-surface-low dark:bg-slate-800 text-outline dark:text-slate-300 font-bold hover:bg-white dark:hover:bg-slate-700 transition-colors active:scale-95"
      >
        <span className="material-symbols-outlined">logout</span>
        <span>Đăng xuất / Đổi tài khoản</span>
      </button>

      {showSignOutPrompt && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="signout-prompt-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowSignOutPrompt(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="w-full max-w-md rounded-3xl bg-surface-lowest dark:bg-slate-800 p-6 craft-shadow space-y-4">
            <h3
              id="signout-prompt-title"
              className="font-headline font-extrabold text-lg text-primary"
            >
              {promptConfig.title}
            </h3>
            <p className="text-sm text-on-surface-variant dark:text-slate-300 leading-relaxed">
              {promptConfig.message}
            </p>

            {promptConfig.keepProgressLabel ? (
              <div className="space-y-2.5 pt-1">
                <button
                  type="button"
                  onClick={handleKeepProgress}
                  className="w-full py-3 rounded-full hero-gradient text-white font-bold text-sm shadow-lg"
                >
                  {promptConfig.keepProgressLabel}
                </button>
                <button
                  type="button"
                  onClick={handleConfirmLogout}
                  className="w-full py-3 rounded-full border-2 border-primary text-primary font-bold text-sm"
                >
                  {promptConfig.confirmLabel}
                </button>
                <button
                  type="button"
                  onClick={() => setShowSignOutPrompt(false)}
                  className="w-full py-2 text-xs font-bold text-outline"
                >
                  {promptConfig.cancelLabel}
                </button>
              </div>
            ) : (
              <div className="flex gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setShowSignOutPrompt(false)}
                  className="flex-1 py-3 rounded-full bg-surface-low dark:bg-slate-700 text-on-surface dark:text-white font-bold text-sm"
                >
                  {promptConfig.cancelLabel}
                </button>
                <button
                  type="button"
                  onClick={handleConfirmLogout}
                  className="flex-1 py-3 rounded-full bg-primary text-white font-bold text-sm"
                >
                  {promptConfig.confirmLabel}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
