import React from "react";
import type { TabKey } from "../types";

interface TopAppBarProps {
  username: string;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onOpenSettings: () => void;
}

export const TopAppBar: React.FC<TopAppBarProps> = ({
  username,
  darkMode,
  onToggleDarkMode,
  onOpenSettings,
}) => {
  const initials = username
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("") || "LL";

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-rose-50/85 dark:bg-slate-900/85 backdrop-blur-xl shadow-sm">
      <div className="max-w-5xl mx-auto flex justify-between items-center px-6 py-3.5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full hero-gradient text-white font-headline font-extrabold text-sm flex items-center justify-center shadow-md shadow-primary/20">
            {initials}
          </div>
          <div>
            <h1 className="font-headline font-extrabold text-lg text-primary dark:text-red-400 leading-tight">
              Learning Lab
            </h1>
            <p className="text-[11px] text-on-surface-variant dark:text-slate-400 font-medium">
              PHP · Laravel · SOLID Playground
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleDarkMode}
            title={darkMode ? "Chế độ sáng" : "Chế độ tối"}
            className="p-2 rounded-full hover:bg-rose-200/50 dark:hover:bg-slate-800 transition-transform active:scale-95"
          >
            <span className="material-symbols-outlined text-on-surface-variant dark:text-slate-300">
              {darkMode ? "light_mode" : "dark_mode"}
            </span>
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            title="Cài đặt"
            className="p-2 rounded-full hover:bg-rose-200/50 dark:hover:bg-slate-800 transition-transform active:scale-95"
          >
            <span className="material-symbols-outlined text-on-surface-variant dark:text-slate-300">
              settings
            </span>
          </button>
        </div>
      </div>
    </header>
  );
};

interface BottomNavBarProps {
  activeTab: TabKey;
  dueCount: number;
  onSelectTab: (tab: TabKey) => void;
}

const NAV_ITEMS: { key: TabKey; label: string; icon: string }[] = [
  { key: "learn", label: "Learn", icon: "school" },
  { key: "analyze", label: "Analyze", icon: "psychology" },
  { key: "stats", label: "Stats", icon: "leaderboard" },
  { key: "profile", label: "Profile", icon: "person" },
];

export const BottomNavBar: React.FC<BottomNavBarProps> = ({
  activeTab,
  dueCount,
  onSelectTab,
}) => {
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-white/92 dark:bg-slate-950/92 backdrop-blur-2xl rounded-t-[2.5rem] shadow-[0_-8px_30px_rgba(77,33,38,0.06)]">
      <div className="max-w-3xl mx-auto flex justify-around items-center pt-3 pb-4 px-4">
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => onSelectTab(item.key)}
              className={`relative flex flex-col items-center justify-center px-5 py-2 rounded-full transition-all duration-200 active:scale-90 ${
                isActive
                  ? "bg-red-100 dark:bg-red-900/40 text-primary dark:text-red-300 scale-105"
                  : "text-rose-900/45 dark:text-slate-400 hover:text-primary dark:hover:text-red-400"
              }`}
            >
              <span
                className={`material-symbols-outlined ${
                  isActive ? "material-symbols-filled" : ""
                }`}
              >
                {item.icon}
              </span>
              <span className="font-body font-semibold text-[11px] mt-0.5">
                {item.label}
              </span>
              {item.key === "learn" && dueCount > 0 && (
                <span className="absolute -top-0.5 right-2 min-w-[18px] h-[18px] px-1 rounded-full bg-primary text-white text-[10px] font-bold flex items-center justify-center">
                  {dueCount > 99 ? "99+" : dueCount}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
};
