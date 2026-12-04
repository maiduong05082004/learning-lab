import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import {
  getStoredToken,
  mobileApi,
  setStoredToken,
} from "./src/api/client";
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
  const [user, setUser] = useState<UserProfile | null>(null);
  const [dueCount, setDueCount] = useState(0);
  const [activeTab, setActiveTab] = useState<TabKey>("learn");
  const [subView, setSubView] = useState<ProfileSubView>("main");
  const [darkMode, setDarkMode] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const palette = darkMode ? DARK_PALETTE : LIGHT_PALETTE;

  const refreshProfile = useCallback(async () => {
    const [me, stats] = await Promise.all([mobileApi.getMe(), mobileApi.getStatsOverview()]);
    setUser(me);
    setDueCount(stats.due_now_count);
  }, []);

  const bootstrap = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const token = await getStoredToken();
      if (token) {
        await refreshProfile();
      } else {
        const guest = await mobileApi.guestLogin();
        await setStoredToken(guest.access_token);
        setUser(guest.user);
        const stats = await mobileApi.getStatsOverview();
        setDueCount(stats.due_now_count);
      }
    } catch {
      await setStoredToken(null);
      try {
        const guest = await mobileApi.guestLogin();
        await setStoredToken(guest.access_token);
        setUser(guest.user);
        const stats = await mobileApi.getStatsOverview();
        setDueCount(stats.due_now_count);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Không thể kết nối Backend API");
      }
    } finally {
      setLoading(false);
    }
  }, [refreshProfile]);

  useEffect(() => {
    void bootstrap();
  }, [bootstrap]);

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
    <SafeAreaView style={[styles.root, { backgroundColor: palette.surface }]}>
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
            onStudyProgress={() => void refreshProfile()}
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
                onUpdated={(nextUser) => setUser(nextUser)}
              />
            )}
            {subView === "auth" && (
              <AuthScreen
                palette={palette}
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

      {/* Bottom Tab Bar */}
      <View style={[styles.bottomNav, { backgroundColor: palette.glassBg }]}>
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
    paddingBottom: 16,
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
