import React from "react";
import { Platform, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { CraftPalette, RADII } from "../theme/tokens";
import type { TabKey } from "../types";

/** The app's top bar and bottom tab bar (same roles as web/src/components/LayoutChrome.tsx). */

const NAV_TABS: { key: TabKey; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { key: "learn", label: "Learn", icon: "school" },
  { key: "analyze", label: "Analyze", icon: "sparkles" },
  { key: "stats", label: "Stats", icon: "bar-chart" },
  { key: "profile", label: "Profile", icon: "person" },
];

export const TopAppBar: React.FC<{
  palette: CraftPalette;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onOpenSettings: () => void;
}> = ({ palette, darkMode, onToggleDarkMode, onOpenSettings }) => (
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
      <TouchableOpacity onPress={onToggleDarkMode} style={styles.iconBtn}>
        <Ionicons name={darkMode ? "sunny-outline" : "moon-outline"} size={20} color={palette.onSurfaceVariant} />
      </TouchableOpacity>
      <TouchableOpacity onPress={onOpenSettings} style={styles.iconBtn}>
        <Ionicons name="settings-outline" size={20} color={palette.onSurfaceVariant} />
      </TouchableOpacity>
    </View>
  </View>
);

/** Hidden while typing (`hidden`) so it never sits on top of the focused input. */
export const BottomNavBar: React.FC<{
  palette: CraftPalette;
  activeTab: TabKey;
  dueCount: number;
  bottomInset: number;
  hidden: boolean;
  onSelectTab: (tab: TabKey) => void;
}> = ({ palette, activeTab, dueCount, bottomInset, hidden, onSelectTab }) => (
  <View
    style={[
      styles.bottomNav,
      { backgroundColor: palette.glassBg, paddingBottom: 16 + bottomInset },
      hidden && styles.hidden,
    ]}
  >
    {NAV_TABS.map((tab) => {
      const active = activeTab === tab.key;
      return (
        <TouchableOpacity
          key={tab.key}
          onPress={() => onSelectTab(tab.key)}
          style={[styles.navBtn, active && { backgroundColor: palette.surfaceContainer }]}
        >
          <Ionicons name={tab.icon} size={20} color={active ? palette.primary : palette.outline} />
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
);

const styles = StyleSheet.create({
  hidden: { display: "none" },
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
