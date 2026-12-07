import React, { useCallback, useEffect, useState } from "react";
import { api, getStoredToken, isAuthError, setStoredToken } from "./api/client";
import { BottomNavBar, TopAppBar } from "./components/LayoutChrome";
import { AnalyzePage } from "./pages/AnalyzePage";
import { LearnPage } from "./pages/LearnPage";
import { ProfilePage } from "./pages/ProfilePage";
import { StatsPage } from "./pages/StatsPage";
import {
  AuthView,
  HistoryView,
  SettingsView,
  VaultView,
} from "./pages/VaultAndHistoryViews";
import type { ProfileSubView, TabKey, UserProfile } from "./types";

export function App() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [dueCount, setDueCount] = useState<number>(0);
  const [activeTab, setActiveTab] = useState<TabKey>("learn");
  const [profileSubView, setProfileSubView] = useState<ProfileSubView>("main");
  const [darkMode, setDarkMode] = useState<boolean>(false);
  const [booting, setBooting] = useState<boolean>(true);
  const [bootError, setBootError] = useState<string>("");
  const [accountDeleted, setAccountDeleted] = useState<boolean>(false);

  const refreshProfileAndDue = useCallback(async () => {
    const [me, stats] = await Promise.all([api.getMe(), api.getStatsOverview()]);
    setUser(me);
    setDueCount(stats.due_now_count);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
  }, [darkMode]);

  useEffect(() => {
    const init = async () => {
      try {
        const token = getStoredToken();
        if (token) {
          try {
            await refreshProfileAndDue();
          } catch (err) {
            if (!isAuthError(err)) {
              throw err;
            }
            setStoredToken(null);
            const guest = await api.guestLogin();
            setStoredToken(guest.access_token);
            setUser(guest.user);
            const stats = await api.getStatsOverview();
            setDueCount(stats.due_now_count);
          }
        } else {
          const guest = await api.guestLogin();
          setStoredToken(guest.access_token);
          setUser(guest.user);
          const stats = await api.getStatsOverview();
          setDueCount(stats.due_now_count);
        }
      } catch (err) {
        setBootError(err instanceof Error ? err.message : "Không thể kết nối máy chủ API");
      } finally {
        setBooting(false);
      }
    };
    void init();
  }, [refreshProfileAndDue]);

  const handleSelectTab = (tab: TabKey) => {
    setActiveTab(tab);
    if (tab === "profile") {
      setProfileSubView("main");
    }
  };

  if (booting) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface text-on-surface">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 mx-auto rounded-full hero-gradient animate-pulse" />
          <p className="font-headline font-bold text-lg">Đang khởi động Learning Lab...</p>
        </div>
      </div>
    );
  }

  if (bootError || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-surface text-on-surface">
        <div className="max-w-md w-full bg-surface-lowest rounded-3xl p-8 craft-shadow text-center space-y-4">
          <h1 className="font-headline font-extrabold text-2xl text-primary">
            Chưa kết nối được Backend
          </h1>
          <p className="text-sm text-on-surface-variant">{bootError}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="hero-gradient text-white px-6 py-3 rounded-full font-bold text-sm"
          >
            Thử lại
          </button>
        </div>
      </div>
    );
  }

  if (accountDeleted) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-surface dark:bg-slate-900 text-on-surface dark:text-slate-100">
        <div className="w-full max-w-md">
          <AuthView
            onAuthenticated={(token, nextUser) => {
              setStoredToken(token);
              setAccountDeleted(false);
              setUser(nextUser);
              setActiveTab("learn");
              setProfileSubView("main");
              void refreshProfileAndDue();
            }}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-28 pt-24 px-4 sm:px-6 bg-surface dark:bg-slate-900 text-on-surface dark:text-slate-100 transition-colors">
      <TopAppBar
        username={user.username}
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode((d) => !d)}
        onOpenSettings={() => {
          setActiveTab("profile");
          setProfileSubView("settings");
        }}
      />

      <main className="max-w-5xl mx-auto">
        {activeTab === "learn" && (
          <LearnPage
            onStudyProgress={() => void refreshProfileAndDue()}
            onGoAnalyze={() => setActiveTab("analyze")}
          />
        )}

        {activeTab === "analyze" && (
          <AnalyzePage onVaultUpdated={() => void refreshProfileAndDue()} />
        )}

        {activeTab === "stats" && (
          <StatsPage
            user={user}
            onStartDueReview={() => setActiveTab("learn")}
          />
        )}

        {activeTab === "profile" && (
          <>
            {profileSubView === "main" && (
              <ProfilePage
                user={user}
                onOpenSubView={setProfileSubView}
                onGoAnalyze={() => setActiveTab("analyze")}
                onLogout={() => setProfileSubView("auth")}
                onUpgraded={(token, nextUser) => {
                  setStoredToken(token);
                  setUser(nextUser);
                }}
              />
            )}
            {profileSubView === "vault" && (
              <VaultView
                onBack={() => setProfileSubView("main")}
                onVaultChanged={() => void refreshProfileAndDue()}
              />
            )}
            {profileSubView === "history" && (
              <HistoryView onBack={() => setProfileSubView("main")} />
            )}
            {profileSubView === "settings" && (
              <SettingsView
                user={user}
                onBack={() => setProfileSubView("main")}
                onUpdated={(updated) => setUser(updated)}
                onDeleted={() => {
                  setStoredToken(null);
                  setAccountDeleted(true);
                  setProfileSubView("auth");
                }}
              />
            )}
            {profileSubView === "auth" && (
              <AuthView
                upgradeGuest={!accountDeleted && user.is_guest}
                onCancel={accountDeleted ? undefined : () => setProfileSubView("main")}
                onAuthenticated={(token, nextUser) => {
                  setStoredToken(token);
                  setAccountDeleted(false);
                  setUser(nextUser);
                  setProfileSubView("main");
                  void refreshProfileAndDue();
                }}
              />
            )}
          </>
        )}
      </main>

      <BottomNavBar
        activeTab={activeTab}
        dueCount={dueCount}
        onSelectTab={handleSelectTab}
      />
    </div>
  );
}

export default App;
