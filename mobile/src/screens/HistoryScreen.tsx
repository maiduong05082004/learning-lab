import React, { useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { mobileApi } from "../api/client";
import { CraftPalette, RADII } from "../theme/tokens";
import type { StudySessionRecord } from "../types";
import { SubHeader } from "./SubHeader";

export const HistoryScreen: React.FC<{ palette: CraftPalette; onBack: () => void }> = ({
  palette,
  onBack,
}) => {
  const [sessions, setSessions] = useState<StudySessionRecord[]>([]);

  useEffect(() => {
    void mobileApi.getStudyHistory().then((res) => setSessions(res.items));
  }, []);

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      <SubHeader title="Lịch sử học tập" onBack={onBack} palette={palette} />
      {sessions.map((s) => (
        <View
          key={s.id}
          style={[
            styles.card,
            {
              backgroundColor: palette.surfaceLow,
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
            },
          ]}
        >
          <View style={{ flex: 1 }}>
            <Text style={{ color: palette.onSurface, fontWeight: "700", fontSize: 14 }}>
              {s.category} ({s.mode})
            </Text>
            <Text style={{ color: palette.onSurfaceVariant, fontSize: 12 }}>
              Đúng {s.correct_count}/{s.total_questions} câu
            </Text>
          </View>
          <View style={[styles.xpPill, { backgroundColor: palette.primary }]}>
            <Text style={{ color: "#fff", fontSize: 12, fontWeight: "800" }}>+{s.xp_earned} XP</Text>
          </View>
        </View>
      ))}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { padding: 18, paddingBottom: 110, gap: 12 },
  card: { borderRadius: RADII.lg, padding: 18, gap: 12 },
  xpPill: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: RADII.full },
});
