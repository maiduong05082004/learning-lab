import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  BackHandler,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaProvider, SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import {
  getStoredToken,
  isAuthError,
  mobileApi,
  setStoredToken,
} from "./src/api/client";
import { useKeyboardVisible } from "./src/hooks/useKeyboardVisible";
import { resolveBack } from "./src/navigation/backNavigation";
import { syncDailyReminder } from "./src/notifications/dailyReminder";
import { guideSignInAction, needsOnboarding } from "./src/onboarding/onboardingPlan";
import { AnalyzeScreen } from "./src/screens/AnalyzeScreen";
import { BottomNavBar, TopAppBar } from "./src/screens/AppChrome";
import { LearnScreen } from "./src/screens/LearnScreen";
import { LibraryScreen } from "./src/screens/LibraryScreen";
import { OnboardingScreen } from "./src/screens/OnboardingScreen";
import { ProfileScreen } from "./src/screens/ProfileScreen";
import { StatsScreen } from "./src/screens/StatsScreen";
import {
  AuthScreen,
  HistoryScreen,
  SettingsScreen,
  VaultScreen,
} from "./src/screens/VaultAndSettingsScreens";
import { DARK_PALETTE, LIGHT_PALETTE, RADII } from "./src/theme/tokens";
import type { ProfileSubView, TabKey, UserProfile } from "./src/types";

export default function App() {
  return (
    <SafeAreaProvider>
      {/* Outermost so its frame starts at screen top: iOS pads the whole app by the keyboard height */}
      <KeyboardAvoidingView
        style={styles.root}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <LearningLabApp />
      </KeyboardAvoidingView>
    </SafeAreaProvider>
  );
}

function LearningLabApp() {
  const insets = useSafeAreaInsets();
  const keyboardVisible = useKeyboardVisible();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [dueCount, setDueCount] = useState(0);
  const [activeTab, setActiveTab] = useState<TabKey>("learn");
  const [learnCategory, setLearnCategory] = useState("All");
  const [subView, setSubView] = useState<ProfileSubView>("main");
  const [darkMode, setDarkMode] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [signedOut, setSignedOut] = useState(false);

  const palette = darkMode ? DARK_PALETTE : LIGHT_PALETTE;

  const refreshProfile = useCallback(async () => {
    const [me, stats] = await Promise.all([mobileApi.getMe(), mobileApi.getStatsOverview()]);
    setUser(me);
    setDueCount(stats.due_now_count);
  }, []);

  const startGuestSession = useCallback(async () => {
    const guest = await mobileApi.guestLogin();
    await setStoredToken(guest.access_token);
    setUser(guest.user);
    const stats = await mobileApi.getStatsOverview();
    setDueCount(stats.due_now_count);
  }, []);

  const bootstrap = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const token = await getStoredToken();
      if (!token) {
        await startGuestSession();
        return;
      }
      try {
        await refreshProfile();
      } catch (err) {
        // Only a rejected token ends the session; offline or a server error keeps the user signed in.
        if (!isAuthError(err)) throw err;
        await setStoredToken(null);
        await startGuestSession();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể kết nối Backend API");
    } finally {
      setLoading(false);
    }
  }, [refreshProfile, startGuestSession]);

  useEffect(() => {
    void bootstrap();
  }, [bootstrap]);

  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (signedOut) return false;
      const next = resolveBack({ activeTab, subView });
      if (!next) return false;
      setActiveTab(next.activeTab);
      setSubView(next.subView);
      return true;
    });
    return () => sub.remove();
  }, [activeTab, subView, signedOut]);

  // Keep the OS reminder in step with the profile (launch, account switch, settings, due count).
  // Never prompts here: the permission is asked only right after a user action (see below).
  const hasUser = user !== null;
  const reminderEnabled = user?.reminder_enabled ?? false;
  const reminderTime = user?.reminder_time ?? "";
  const reminderPromptedRef = useRef(false);
  const syncReminder = useCallback(
    (settings: { enabled: boolean; time: string }, mayPrompt: boolean) => {
      syncDailyReminder({ ...settings, dueCount }, mayPrompt).catch((err: unknown) => {
        if (__DEV__) console.warn("Daily reminder sync failed", err);
      });
    },
    [dueCount]
  );

  useEffect(() => {
    if (!hasUser) return;
    syncReminder({ enabled: reminderEnabled, time: reminderTime }, false);
  }, [hasUser, reminderEnabled, reminderTime, syncReminder]);

  const askReminderAfterStudy = () => {
    if (reminderPromptedRef.current || !reminderEnabled) return;
    reminderPromptedRef.current = true;
    syncReminder({ enabled: reminderEnabled, time: reminderTime }, true);
  };

  const isGuestUser = user?.is_guest ?? false;
  const handleSignOut = useCallback(
    async (deleteGuestOnServer = false) => {
      if (deleteGuestOnServer && isGuestUser) {
        try {
          await mobileApi.deleteAccount();
        } catch {
          // Best-effort: network/server failure must not block local sign-out; cron cleans up later.
        }
      }
      await setStoredToken(null);
      void syncDailyReminder({ enabled: false, time: "", dueCount: 0 }, false).catch(() => undefined);
      reminderPromptedRef.current = false;
      setUser(null);
      setDueCount(0);
      setLearnCategory("All");
      setActiveTab("learn");
      setSubView("main");
      setSignedOut(true);
    },
    [isGuestUser]
  );

  // The guide's "Đăng nhập" link: only a guest still in the guide is deleted (same rule as web, review P12b S1).
  const signInFromGuide = async () => {
    let me: UserProfile | null = null;
    try {
      me = await mobileApi.getMe();
    } catch (err) {
      if (!isAuthError(err)) throw err; // offline: the guide shows the error and nothing is deleted
    }
    const action = guideSignInAction(me);
    if (action === "close-guide" && me) {
      setUser(me);
      void refreshProfile().catch(() => undefined);
      return;
    }
    await handleSignOut(action === "delete-guest");
  };

  if (loading) {
    return (
      <SafeAreaView style={[styles.centered, { backgroundColor: palette.surface }]}>
        <ActivityIndicator size="large" color={palette.primary} />
        <Text style={{ color: palette.onSurface, fontWeight: "700", marginTop: 12 }}>
          Đang khởi động Learning Lab...
        </Text>
      </SafeAreaView>
    );
  }

  if (signedOut) {
    return (
      <SafeAreaView
        edges={["top", "left", "right"]}
        style={[styles.root, { backgroundColor: palette.surface }]}
      >
        <StatusBar style={darkMode ? "light" : "dark"} />
        <AuthScreen
          palette={palette}
          onAuthenticated={(token, nextUser) => {
            void (async () => {
              await setStoredToken(token);
              setUser(nextUser);
              setSignedOut(false);
              try {
                await refreshProfile();
              } catch {
                // nextUser is already applied; stats will refresh on next focus/action.
              }
            })();
          }}
        />
      </SafeAreaView>
    );
  }

  if (error || !user) {
    return (
      <SafeAreaView style={[styles.centered, { backgroundColor: palette.surface, padding: 24 }]}>
        <Text style={{ color: palette.primary, fontSize: 20, fontWeight: "800", marginBottom: 8 }}>
          Chưa kết nối được Backend
        </Text>
        <Text style={{ color: palette.onSurfaceVariant, textAlign: "center", marginBottom: 16 }}>
          {error}
        </Text>
        <TouchableOpacity
          onPress={() => void bootstrap()}
          style={[styles.retryBtn, { backgroundColor: palette.primary }]}
        >
          <Text style={{ color: "#fff", fontWeight: "800" }}>Thử lại</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  if (needsOnboarding(user)) {
    return (
      <SafeAreaView style={[styles.root, { backgroundColor: palette.surface }]}>
        <StatusBar style={darkMode ? "light" : "dark"} />
        <OnboardingScreen
          palette={palette}
          user={user}
          onDone={(saved, reminder) => {
            setUser(saved);
            setLearnCategory(saved.preferred_topics?.includes("AI Thực chiến") ? "AI Thực chiến" : "All");
            setActiveTab("learn");
            setSubView("main");
            if (reminder?.enabled) {
              // Right after the learner picked a time: the moment to ask for notification permission.
              reminderPromptedRef.current = true;
              syncReminder(reminder, true);
            }
            void refreshProfile().catch(() => undefined);
          }}
          onSignIn={signInFromGuide}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      edges={["top", "left", "right"]}
      style={[styles.root, { backgroundColor: palette.surface }]}
    >
      <StatusBar style={darkMode ? "light" : "dark"} />

      <TopAppBar
        palette={palette}
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode((d) => !d)}
        onOpenSettings={() => {
          setActiveTab("profile");
          setSubView("settings");
        }}
      />

      {/* Main Content */}
      <View style={{ flex: 1 }}>
        {activeTab === "learn" && (
          <LearnScreen
            initialCategory={learnCategory}
            palette={palette}
            onStudyProgress={() => {
              void refreshProfile();
              askReminderAfterStudy();
            }}
            onGoAnalyze={() => setActiveTab("analyze")}
            onOpenLibrary={() => {
              setActiveTab("profile");
              setSubView("library");
            }}
          />
        )}
        {activeTab === "analyze" && (
          <AnalyzeScreen palette={palette} onVaultUpdated={() => void refreshProfile()} />
        )}
        {activeTab === "stats" && (
          <StatsScreen
            palette={palette}
            user={user}
            onStartDueReview={() => { setLearnCategory("All"); setActiveTab("learn"); }}
          />
        )}
        {activeTab === "profile" && (
          <>
            {subView === "main" && (
              <ProfileScreen
                palette={palette}
                user={user}
                onOpenSubView={setSubView}
                onGoAnalyze={() => setActiveTab("analyze")}
                onLogout={() => void handleSignOut(true)}
                onUpgraded={async (token, nextUser) => {
                  await setStoredToken(token);
                  setUser(nextUser);
                }}
              />
            )}
            {subView === "vault" && (
              <VaultScreen
                palette={palette}
                onBack={() => setSubView("main")}
                onVaultChanged={() => void refreshProfile()}
              />
            )}
            {subView === "library" && (
              <LibraryScreen
                palette={palette}
                onBack={() => setSubView("main")}
                onVaultChanged={() => void refreshProfile()}
                onGoLearn={(category) => {
                  setLearnCategory(category);
                  setSubView("main");
                  setActiveTab("learn");
                }}
              />
            )}
            {subView === "history" && (
              <HistoryScreen palette={palette} onBack={() => setSubView("main")} />
            )}
            {subView === "settings" && (
              <SettingsScreen
                palette={palette}
                user={user}
                darkMode={darkMode}
                onToggleDarkMode={() => setDarkMode((d) => !d)}
                onBack={() => setSubView("main")}
                onUpdated={(nextUser) => {
                  setUser(nextUser);
                  syncReminder(
                    { enabled: nextUser.reminder_enabled, time: nextUser.reminder_time },
                    true
                  );
                }}
                onAccountDeleted={() => void handleSignOut(false)}
              />
            )}
          </>
        )}
      </View>

      <BottomNavBar
        palette={palette}
        activeTab={activeTab}
        dueCount={dueCount}
        bottomInset={insets.bottom}
        hidden={keyboardVisible}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          if (tab === "profile") setSubView("main");
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  centered: { flex: 1, justifyContent: "center", alignItems: "center" },
  retryBtn: { paddingHorizontal: 24, paddingVertical: 12, borderRadius: RADII.full },
});
