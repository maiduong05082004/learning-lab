import React, { useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { mobileApi } from "../api/client";
import { CraftPalette, RADII } from "../theme/tokens";
import type { StatsOverview, UserProfile } from "../types";

interface StatsScreenProps {
  palette: CraftPalette;
  user: UserProfile;
  onStartDueReview: () => void;
}

export const StatsScreen: React.FC<StatsScreenProps> = ({
  palette,
  user,
  onStartDueReview,
}) => {
  const [stats, setStats] = useState<StatsOverview | null>(null);

  useEffect(() => {
    void mobileApi.getStatsOverview().then(setStats);
  }, [user.xp, user.vault_count]);

  if (!stats) {
    return (
      <View style={styles.loading}>
        <Text style={{ color: palette.onSurfaceVariant }}>Đang tải thống kê...</Text>
      </View>
    );
  }

  const maxReviews = Math.max(1, ...stats.weekly_activity.map((d) => d.reviews));
  const dailyPct = Math.min(100, Math.round((stats.today_reviews / Math.max(1, stats.daily_goal)) * 100));

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      <Text style={[styles.title, { color: palette.onSurface }]}>Thống kê & Lịch ôn tập</Text>

      <View style={styles.grid}>
        {[
          { label: "Độ chính xác", value: `${stats.accuracy_rate}%` },
          { label: "Thành thạo", value: `${stats.mastered_count}/${stats.total_questions}` },
          { label: "Đến hạn hôm nay", value: String(stats.due_now_count) },
          { label: "Mục tiêu ngày", value: `${stats.today_reviews}/${stats.daily_goal}` },
        ].map((m) => (
          <View key={m.label} style={[styles.metricCard, { backgroundColor: palette.surfaceLow }]}>
            <Text style={{ color: palette.onSurface, fontSize: 22, fontWeight: "900" }}>
              {m.value}
            </Text>
            <Text style={{ color: palette.onSurfaceVariant, fontSize: 11, fontWeight: "700" }}>
              {m.label}
            </Text>
          </View>
        ))}
      </View>

      {/* Daily Goal */}
      <View style={[styles.card, { backgroundColor: palette.surfaceLowest }]}>
        <View style={styles.rowBetween}>
          <Text style={{ color: palette.onSurface, fontSize: 16, fontWeight: "800" }}>
            Mục tiêu hôm nay ({dailyPct}%)
          </Text>
          <Text style={{ color: palette.primary, fontSize: 12, fontWeight: "700" }}>
            Nhắc lúc {stats.reminder_time}
          </Text>
        </View>
        <View style={[styles.track, { backgroundColor: palette.surfaceHighest }]}>
          <View style={[styles.fill, { backgroundColor: palette.primary, width: `${dailyPct}%` }]} />
        </View>
        <TouchableOpacity onPress={onStartDueReview}>
          <LinearGradient
            colors={[palette.primary, palette.primaryContainer]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.cta}
          >
            <Text style={{ color: "#fff", fontWeight: "800", fontSize: 14 }}>
              Ôn ngay {stats.due_now_count} câu đến hạn
            </Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>

      {/* 7-day chart */}
      <View style={[styles.card, { backgroundColor: palette.surfaceLowest }]}>
        <Text style={{ color: palette.onSurface, fontSize: 16, fontWeight: "800" }}>
          Hoạt động 7 ngày gần nhất
        </Text>
        <View style={styles.chartRow}>
          {stats.weekly_activity.map((day) => {
            const h = Math.max(10, Math.round((day.reviews / maxReviews) * 84));
            return (
              <View key={day.date} style={styles.barCol}>
                <Text style={{ color: palette.primary, fontSize: 11, fontWeight: "800" }}>
                  {day.reviews}
                </Text>
                <LinearGradient
                  colors={[palette.primary, palette.primaryContainer]}
                  style={[styles.bar, { height: h }]}
                />
                <Text style={{ color: palette.onSurfaceVariant, fontSize: 11 }}>{day.label}</Text>
              </View>
            );
          })}
        </View>
      </View>

      {/* 5-day Schedule */}
      <View style={[styles.card, { backgroundColor: palette.surfaceLow }]}>
        <Text style={{ color: palette.onSurface, fontSize: 16, fontWeight: "800" }}>
          Lịch ôn tập 5 ngày tới
        </Text>
        {stats.schedule_days.map((d) => (
          <View
            key={d.date}
            style={[styles.scheduleRow, { backgroundColor: palette.surfaceLowest }]}
          >
            <View>
              <Text style={{ color: palette.onSurface, fontWeight: "700", fontSize: 14 }}>
                {d.label}
              </Text>
              <Text style={{ color: palette.onSurfaceVariant, fontSize: 11 }}>{d.date}</Text>
            </View>
            <View style={[styles.duePill, { backgroundColor: palette.secondaryContainer }]}>
              <Text style={{ color: palette.onSecondaryContainer, fontSize: 12, fontWeight: "800" }}>
                {d.due_count} câu
              </Text>
            </View>
          </View>
        ))}
      </View>

      {/* Badges */}
      <View style={[styles.card, { backgroundColor: palette.surfaceLow }]}>
        <Text style={{ color: palette.onSurface, fontSize: 16, fontWeight: "800" }}>
          Huy chương ({user.badges_unlocked}/{user.badges.length})
        </Text>
        {user.badges.map((b) => (
          <View
            key={b.code}
            style={[
              styles.badgeItem,
              { backgroundColor: palette.surfaceLowest, opacity: b.unlocked ? 1 : 0.5 },
            ]}
          >
            <Ionicons
              name={b.unlocked ? "ribbon" : "ribbon-outline"}
              size={22}
              color={b.unlocked ? palette.primary : palette.outline}
            />
            <View style={{ flex: 1 }}>
              <Text style={{ color: palette.onSurface, fontWeight: "700", fontSize: 14 }}>
                {b.name}
              </Text>
              <Text style={{ color: palette.onSurfaceVariant, fontSize: 12 }}>
                {b.description}
              </Text>
            </View>
          </View>
        ))}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  loading: { flex: 1, justifyContent: "center", alignItems: "center" },
  container: { padding: 18, paddingBottom: 110, gap: 14 },
  title: { fontSize: 26, fontWeight: "800" },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  metricCard: { width: "48%", borderRadius: RADII.md, padding: 16, gap: 4 },
  card: { borderRadius: RADII.lg, padding: 18, gap: 12 },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  track: { height: 10, borderRadius: RADII.full, overflow: "hidden" },
  fill: { height: "100%", borderRadius: RADII.full },
  cta: { paddingVertical: 13, borderRadius: RADII.full, alignItems: "center" },
  chartRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", height: 120 },
  barCol: { alignItems: "center", gap: 6, flex: 1 },
  bar: { width: 22, borderTopLeftRadius: 8, borderTopRightRadius: 8 },
  scheduleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 13,
    borderRadius: 14,
  },
  duePill: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: RADII.full },
  badgeItem: { flexDirection: "row", alignItems: "center", gap: 12, padding: 12, borderRadius: 14 },
});
