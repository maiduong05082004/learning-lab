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
import { Ionicons } from "@expo/vector-icons";
import {
  getStoredToken,
  isAuthError,
  mobileApi,
  setStoredToken,
} from "./src/api/client";
import { useKeyboardVisible } from "./src/hooks/useKeyboardVisible";
import { resolveBack } from "./src/navigation/backNavigation";
import { syncDailyReminder } from "./src/notifications/dailyReminder";
import { AnalyzeScreen } from "./src/screens/AnalyzeScreen";
import { LearnScreen } from "./src/screens/LearnScreen";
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

const NAV_TABS: { key: TabKey; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { key: "learn", label: "Learn", icon: "school" },
  { key: "analyze", label: "Analyze", icon: "sparkles" },
  { key: "stats", label: "Stats", icon: "bar-chart" },
  { key: "profile", label: "Profile", icon: "person" },
];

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

  const handleAccountDeleted = useCallback(async () => {
    await setStoredToken(null);
    void syncDailyReminder({ enabled: false, time: "", dueCount: 0 }, false).catch(() => undefined);
    setUser(null);
    setDueCount(0);
    setActiveTab("learn");
    setSubView("main");
    setSignedOut(true);
  }, []);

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
            void setStoredToken(token);
            setUser(nextUser);
            setSignedOut(false);
            void refreshProfile();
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

  return (
    <SafeAreaView
      edges={["top", "left", "right"]}
      style={[styles.root, { backgroundColor: palette.surface }]}
    >
      <StatusBar style={darkMode ? "light" : "dark"} />

      {/* Top App Bar */}
      <View style={[styles.topBar, { backgroundColor: palette.surface }]}>
        <View style={styles.brandRow}>
          <View style={[styles.brandBadge, { backgroundColor: palette.primary }]}>
            <Text style={{ color: "#fff", fontWeight: "900", fontSize: 13 }}>LL</Text>
          </View>
          <View>
            <Text style={[styles.brandTitle, { color: palette.primary }]}>Learning Lab</Text>
            <Text style={{ color: palette.onSurfaceVariant, fontSize: 11 }}>
              {Platform.OS.toUpperCase()} · PHP & Laravel Craft
            </Text>
          </View>
        </View>
        <View style={{ flexDirection: "row", gap: 8 }}>
          <TouchableOpacity onPress={() => setDarkMode((d) => !d)} style={styles.iconBtn}>
            <Ionicons
              name={darkMode ? "sunny-outline" : "moon-outline"}
              size={20}
              color={palette.onSurfaceVariant}
            />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => {
              setActiveTab("profile");
              setSubView("settings");
            }}
            style={styles.iconBtn}
          >
            <Ionicons name="settings-outline" size={20} color={palette.onSurfaceVariant} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Main Content */}
      <View style={{ flex: 1 }}>
        {activeTab === "learn" && (
          <LearnScreen
            palette={palette}
            onStudyProgress={() => {
              void refreshProfile();
              askReminderAfterStudy();
            }}
            onGoAnalyze={() => setActiveTab("analyze")}
          />
        )}
        {activeTab === "analyze" && (
          <AnalyzeScreen palette={palette} onVaultUpdated={() => void refreshProfile()} />
        )}
        {activeTab === "stats" && (
          <StatsScreen
            palette={palette}
            user={user}
            onStartDueReview={() => setActiveTab("learn")}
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
                onLogout={() => setSubView("auth")}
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
                onAccountDeleted={() => void handleAccountDeleted()}
              />
            )}
            {subView === "auth" && (
              <AuthScreen
                palette={palette}
                upgradeGuest={user.is_guest}
                onCancel={() => setSubView("main")}
                onAuthenticated={(token, nextUser) => {
                  void setStoredToken(token);
                  setUser(nextUser);
                  setSubView("main");
                  void refreshProfile();
                }}
              />
            )}
          </>
        )}
      </View>

      {/* Bottom Tab Bar: hidden while typing so it never sits on top of the focused input */}
      <View
        style={[
          styles.bottomNav,
          { backgroundColor: palette.glassBg, paddingBottom: 16 + insets.bottom },
          keyboardVisible && styles.hidden,
        ]}
      >
        {NAV_TABS.map((tab) => {
          const active = activeTab === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              onPress={() => {
                setActiveTab(tab.key);
                if (tab.key === "profile") setSubView("main");
              }}
              style={[
                styles.navBtn,
                active && { backgroundColor: palette.surfaceContainer },
              ]}
            >
              <Ionicons
                name={tab.icon}
                size={20}
                color={active ? palette.primary : palette.outline}
              />
              <Text
                style={{
                  color: active ? palette.primary : palette.outline,
                  fontSize: 11,
                  fontWeight: active ? "800" : "600",
                }}
              >
                {tab.label}
              </Text>
              {tab.key === "learn" && dueCount > 0 && (
                <View style={[styles.dueBadge, { backgroundColor: palette.primary }]}>
                  <Text style={{ color: "#fff", fontSize: 9, fontWeight: "900" }}>{dueCount}</Text>
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  hidden: { display: "none" },
  centered: { flex: 1, justifyContent: "center", alignItems: "center" },
  retryBtn: { paddingHorizontal: 24, paddingVertical: 12, borderRadius: RADII.full },
  topBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  brandRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  brandBadge: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  brandTitle: { fontSize: 17, fontWeight: "800" },
  iconBtn: { padding: 8 },
  bottomNav: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: "row",
    justifyContent: "space-around",
    paddingTop: 10,
    paddingHorizontal: 12,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    shadowColor: "#4d2126",
    shadowOpacity: 0.08,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: -4 },
    elevation: 10,
  },
  navBtn: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: RADII.full,
    gap: 2,
  },
  dueBadge: {
    position: "absolute",
    top: 2,
    right: 6,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    paddingHorizontal: 4,
    alignItems: "center",
    justifyContent: "center",
  },
});
