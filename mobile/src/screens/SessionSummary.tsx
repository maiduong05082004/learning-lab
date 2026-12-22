import React, { useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import type { GoalProgress, SessionSummaryData } from "../learn/sessionSummary";
import { CARD_SHADOW, CraftPalette, RADII } from "../theme/tokens";
import { StudyCard } from "./StudyCard";

interface SessionSummaryProps {
  palette: CraftPalette;
  summary: SessionSummaryData;
  /** Null while /api/stats/overview loads or when it failed: the goal row is then left out. */
  goal: GoalProgress | null;
  sprintMock?: boolean;
  onRestart: () => void;
  onGoAnalyze: () => void;
}

export const SessionSummary: React.FC<SessionSummaryProps> = ({ palette, summary, goal, sprintMock, onRestart, onGoAnalyze }) => {
  // Reviewing wrong cards happens on the device only: flip, read, next. No grading, no XP, no SM-2 change.
  const [reviewIndex, setReviewIndex] = useState<number | null>(null);
  const [showAnswer, setShowAnswer] = useState(false);
  const wrongCount = summary.wrong.length;

  if (reviewIndex !== null && summary.wrong[reviewIndex]) {
    const last = reviewIndex + 1 >= wrongCount;
    return (
      <View style={{ gap: 12 }}>
        <View style={[styles.reviewBar, { backgroundColor: palette.secondaryContainer }]}>
          <Text style={{ color: palette.onSecondaryContainer, fontWeight: "800", fontSize: 12 }}>
            Ôn lại câu sai {reviewIndex + 1}/{wrongCount} · không tính XP
          </Text>
          <TouchableOpacity onPress={() => setReviewIndex(null)}>
            <Text style={{ color: palette.onSecondaryContainer, fontWeight: "900", fontSize: 12 }}>Thoát</Text>
          </TouchableOpacity>
        </View>
        <StudyCard
          palette={palette}
          question={summary.wrong[reviewIndex]}
          mode="flashcard"
          practice
          showAnswer={showAnswer}
          selectedOpt={summary.wrongSelections[summary.wrong[reviewIndex].id] ?? null}
          lastResult={null}
          submitting={false}
          nextLabel={last ? "Xong, về tổng kết" : "Câu sai tiếp theo →"}
          onFlip={() => setShowAnswer(true)}
          onChoose={() => undefined}
          onRate={() => undefined}
          onNext={() => {
            setShowAnswer(false);
            setReviewIndex(last ? null : reviewIndex + 1);
          }}
        />
      </View>
    );
  }

  const stats = [
    { label: "Đúng", value: `${summary.correct}/${summary.total}` },
    { label: "Chính xác", value: `${summary.accuracy}%` },
    { label: "XP", value: `+${summary.xp}` },
    { label: "Thời gian", value: summary.duration },
  ];

  return (
    <View style={[styles.card, { backgroundColor: palette.surfaceLowest }]}>
      <LinearGradient colors={[palette.primary, palette.primaryContainer]} style={styles.doneIcon}>
        <Ionicons name="trophy" size={34} color="#fff" />
      </LinearGradient>
      <Text style={[styles.heading, { color: palette.onSurface }]}>{summary.headline}</Text>

      <View style={styles.statGrid}>
        {stats.map((s) => (
          <View key={s.label} style={[styles.stat, { backgroundColor: palette.surfaceLow }]}>
            <Text style={{ color: palette.onSurface, fontSize: 18, fontWeight: "900" }}>{s.value}</Text>
            <Text style={{ color: palette.onSurfaceVariant, fontSize: 11, fontWeight: "700" }}>{s.label}</Text>
          </View>
        ))}
      </View>

      {sprintMock && <Text style={{ color: palette.onSurface, textAlign: "center", fontWeight: "800" }}>{summary.total !== 40 ? "Chưa hoàn thành đủ 40 câu." : summary.correct >= 32 ? "Đạt mục tiêu luyện 32/40." : "Chưa đạt mục tiêu luyện 32/40. Ôn nhóm sai và thử lại."} Không phải điểm chuẩn VinUni.</Text>}
      {goal ? (
        <View style={[styles.goalBox, { backgroundColor: palette.surfaceLow }]}>
          <View style={styles.goalRow}>
            <Text style={{ color: palette.onSurface, fontWeight: "800", fontSize: 13 }}>Mục tiêu hôm nay</Text>
            <Text style={{ color: palette.primary, fontWeight: "800", fontSize: 13 }}>
              {goal.done}/{goal.target} câu
            </Text>
          </View>
          <View style={[styles.track, { backgroundColor: palette.surfaceHighest }]}>
            <View style={[styles.fill, { width: `${goal.percent}%`, backgroundColor: palette.primary }]} />
          </View>
          <Text style={{ color: palette.onSurfaceVariant, fontSize: 12 }}>
            {goal.met ? "Đã đạt mục tiêu hôm nay. Giữ vững chuỗi ngày học nhé!" : `Còn ${goal.remaining} câu nữa là đạt mục tiêu.`}
          </Text>
        </View>
      ) : null}

      {wrongCount > 0 ? (
        <View style={{ gap: 8, alignSelf: "stretch" }}>
          <Text style={{ color: palette.onSurface, fontWeight: "800", fontSize: 13 }}>Câu cần xem lại</Text>
          {summary.wrong.map((q) => (
            <Text key={q.id} numberOfLines={2} style={{ color: palette.onSurfaceVariant, fontSize: 13 }}>
              • {q.question}
            </Text>
          ))}
          <TouchableOpacity
            onPress={() => {
              setShowAnswer(false);
              setReviewIndex(0);
            }}
            style={[styles.secondaryBtn, { backgroundColor: palette.secondaryContainer }]}
          >
            <Text style={{ color: palette.onSecondaryContainer, fontWeight: "800" }}>Ôn lại {wrongCount} câu sai</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      <TouchableOpacity onPress={onRestart} style={{ alignSelf: "stretch" }}>
        <LinearGradient
          colors={[palette.primary, palette.primaryContainer]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.primaryBtn}
        >
          <Text style={styles.primaryBtnText}>Học tiếp lượt mới</Text>
        </LinearGradient>
      </TouchableOpacity>
      <TouchableOpacity onPress={onGoAnalyze}>
        <Text style={{ color: palette.primary, fontWeight: "800" }}>Nạp thêm kiến thức</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  card: { borderRadius: RADII.lg, padding: 20, gap: 14, alignItems: "center", ...CARD_SHADOW },
  doneIcon: { width: 68, height: 68, borderRadius: 34, alignItems: "center", justifyContent: "center" },
  heading: { fontSize: 24, fontWeight: "800", textAlign: "center" },
  statGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8, alignSelf: "stretch" },
  stat: { flexGrow: 1, flexBasis: "45%", borderRadius: RADII.md, paddingVertical: 12, alignItems: "center", gap: 2 },
  goalBox: { alignSelf: "stretch", borderRadius: RADII.md, padding: 14, gap: 8 },
  goalRow: { flexDirection: "row", justifyContent: "space-between" },
  track: { height: 8, borderRadius: RADII.full, overflow: "hidden" },
  fill: { height: "100%", borderRadius: RADII.full },
  reviewBar: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", borderRadius: RADII.md, padding: 12 },
  secondaryBtn: { borderRadius: RADII.full, paddingVertical: 13, alignItems: "center" },
  primaryBtn: { paddingVertical: 15, borderRadius: RADII.full, alignItems: "center" },
  primaryBtnText: { color: "#fff", fontWeight: "800", fontSize: 15 },
});
