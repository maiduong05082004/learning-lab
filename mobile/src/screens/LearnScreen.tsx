import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { mobileApi } from "../api/client";
import { CraftPalette, RADII } from "../theme/tokens";
import type { QuestionItem, StudyAnswerResponse } from "../types";

interface LearnScreenProps {
  palette: CraftPalette;
  onStudyProgress: () => void;
  onGoAnalyze: () => void;
}

const CATEGORIES = [
  "All",
  "SOLID Principles",
  "PHP Basics",
  "Laravel Advanced",
  "Database & SQL",
  "OOP & Design Patterns",
  "Custom Notes",
];

export const LearnScreen: React.FC<LearnScreenProps> = ({
  palette,
  onStudyProgress,
  onGoAnalyze,
}) => {
  const [studyMode, setStudyMode] = useState<"flashcard" | "quiz">("flashcard");
  const [queueFilter, setQueueFilter] = useState<"due" | "all">("due");
  const [category, setCategory] = useState<string>("All");
  const [queue, setQueue] = useState<QuestionItem[]>([]);
  const [dueCount, setDueCount] = useState<number>(0);
  const [index, setIndex] = useState<number>(0);
  const [showAnswer, setShowAnswer] = useState<boolean>(false);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [lastResult, setLastResult] = useState<StudyAnswerResponse | null>(null);
  const [sessionStats, setSessionStats] = useState({ total: 0, correct: 0, xp: 0 });
  const [sessionDone, setSessionDone] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [startedAt, setStartedAt] = useState<number>(() => Date.now());

  const loadQueue = useCallback(async () => {
    setLoading(true);
    try {
      const res = await mobileApi.getStudyQueue({ mode: queueFilter, category, limit: 10 });
      setQueue(res.items);
      setDueCount(res.due_count);
      setIndex(0);
      setShowAnswer(false);
      setSelectedOpt(null);
      setLastResult(null);
      setSessionDone(false);
      setSessionStats({ total: 0, correct: 0, xp: 0 });
      setStartedAt(Date.now());
    } finally {
      setLoading(false);
    }
  }, [queueFilter, category]);

  useEffect(() => {
    void loadQueue();
  }, [loadQueue]);

  const current = queue[index];

  const handleSubmit = async (quality: number, optIdx?: number) => {
    if (!current || submitting) return;
    setSubmitting(true);
    try {
      const res = await mobileApi.submitAnswer({
        question_id: current.id,
        quality,
        selected_option_index: optIdx,
        mode: queueFilter === "due" ? "due_review" : studyMode,
      });
      setLastResult(res);
      setShowAnswer(true);
      const nextStats = {
        total: sessionStats.total + 1,
        correct: sessionStats.correct + (res.is_correct ? 1 : 0),
        xp: sessionStats.xp + res.xp_earned,
      };
      setSessionStats(nextStats);
      onStudyProgress();

      if (index + 1 >= queue.length) {
        const duration = Math.max(5, Math.round((Date.now() - startedAt) / 1000));
        await mobileApi.completeSession({
          mode: queueFilter === "due" ? "due_review" : studyMode,
          category,
          total_questions: nextStats.total,
          correct_count: nextStats.correct,
          xp_earned: nextStats.xp,
          duration_seconds: duration,
        });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleNext = () => {
    if (index + 1 >= queue.length) {
      setSessionDone(true);
      return;
    }
    setIndex((i) => i + 1);
    setShowAnswer(false);
    setSelectedOpt(null);
    setLastResult(null);
  };

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      {/* Due Pill & Title */}
      <View style={[styles.badgePill, { backgroundColor: palette.secondaryContainer }]}>
        <Ionicons name="time-outline" size={14} color={palette.onSecondaryContainer} />
        <Text style={[styles.badgePillText, { color: palette.onSecondaryContainer }]}>
          {dueCount > 0 ? `${dueCount} câu đến hạn ôn tập` : "Đã hoàn thành lịch hôm nay"}
        </Text>
      </View>

      <Text style={[styles.heading, { color: palette.onSurface }]}>
        Phiên học tập thông minh
      </Text>

      {/* Mode Switcher */}
      <View style={styles.modeRow}>
        {(["flashcard", "quiz"] as const).map((m) => {
          const active = studyMode === m;
          return (
            <TouchableOpacity
              key={m}
              onPress={() => setStudyMode(m)}
              style={[
                styles.modeBtn,
                { backgroundColor: active ? palette.primary : palette.surfaceLow },
              ]}
            >
              <Text style={[styles.modeBtnText, { color: active ? "#fff" : palette.onSurface }]}>
                {m === "flashcard" ? "Flashcard" : "Trắc nghiệm"}
              </Text>
            </TouchableOpacity>
          );
        })}
        <TouchableOpacity
          onPress={() => setQueueFilter((f) => (f === "due" ? "all" : "due"))}
          style={[styles.modeBtn, { backgroundColor: palette.secondaryContainer }]}
        >
          <Text style={[styles.modeBtnText, { color: palette.onSecondaryContainer }]}>
            {queueFilter === "due" ? "Ưu tiên đến hạn" : "Tất cả"}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Categories */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.catScroll}>
        {CATEGORIES.map((cat) => {
          const active = category === cat;
          return (
            <TouchableOpacity
              key={cat}
              onPress={() => setCategory(cat)}
              style={[
                styles.catPill,
                { backgroundColor: active ? palette.primary : palette.surfaceLow },
              ]}
            >
              <Text
                style={{
                  color: active ? "#fff" : palette.onSurfaceVariant,
                  fontSize: 12,
                  fontWeight: "700",
                }}
              >
                {cat === "All" ? "Tất cả chủ đề" : cat}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {loading ? (
        <View style={[styles.card, { backgroundColor: palette.surfaceLow }]}>
          <ActivityIndicator color={palette.primary} />
        </View>
      ) : queue.length === 0 ? (
        <View style={[styles.card, { backgroundColor: palette.surfaceLow, alignItems: "center" }]}>
          <Ionicons name="book-outline" size={40} color={palette.primary} />
          <Text style={[styles.cardQuestion, { color: palette.onSurface, textAlign: "center" }]}>
            Chưa có câu hỏi ở chủ đề này
          </Text>
          <TouchableOpacity onPress={onGoAnalyze} style={{ width: "100%" }}>
            <LinearGradient
              colors={[palette.primary, palette.primaryContainer]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.primaryBtn}
            >
              <Text style={styles.primaryBtnText}>Tạo câu hỏi bằng AI</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      ) : sessionDone ? (
        <View style={[styles.card, { backgroundColor: palette.surfaceLowest, alignItems: "center" }]}>
          <LinearGradient
            colors={[palette.primary, palette.primaryContainer]}
            style={styles.doneIcon}
          >
            <Ionicons name="trophy" size={34} color="#fff" />
          </LinearGradient>
          <Text style={[styles.heading, { color: palette.onSurface, textAlign: "center" }]}>
            Hoàn thành phiên học!
          </Text>
          <Text style={{ color: palette.onSurfaceVariant, textAlign: "center", fontSize: 15 }}>
            Đúng {sessionStats.correct}/{sessionStats.total} câu · Nhận +{sessionStats.xp} XP
          </Text>
          <TouchableOpacity onPress={() => void loadQueue()} style={{ width: "100%", marginTop: 10 }}>
            <LinearGradient
              colors={[palette.primary, palette.primaryContainer]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.primaryBtn}
            >
              <Text style={styles.primaryBtnText}>Học tiếp lượt mới</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={{ gap: 14 }}>
          {/* Progress */}
          <View style={[styles.progressBox, { backgroundColor: palette.surfaceLow }]}>
            <View style={styles.progressHeader}>
              <Text style={{ color: palette.onSurfaceVariant, fontSize: 12, fontWeight: "700" }}>
                Câu {index + 1} / {queue.length}
              </Text>
              <Text style={{ color: palette.primary, fontSize: 12, fontWeight: "800" }}>
                +{sessionStats.xp} XP
              </Text>
            </View>
            <View style={[styles.track, { backgroundColor: palette.surfaceHighest }]}>
              <View
                style={[
                  styles.fill,
                  {
                    backgroundColor: palette.primary,
                    width: `${Math.round(((index + 1) / queue.length) * 100)}%`,
                  },
                ]}
              />
            </View>
          </View>

          {/* Question Card */}
          <View style={[styles.card, { backgroundColor: palette.surfaceLowest }]}>
            <View style={styles.tagRow}>
              <View style={[styles.tag, { backgroundColor: palette.surfaceContainer }]}>
                <Text style={{ color: palette.primary, fontSize: 11, fontWeight: "800" }}>
                  {current.category}
                </Text>
              </View>
              <View style={[styles.tag, { backgroundColor: palette.secondaryContainer }]}>
                <Text style={{ color: palette.onSecondaryContainer, fontSize: 11, fontWeight: "700" }}>
                  {current.topic_tag}
                </Text>
              </View>
            </View>

            <Text style={[styles.cardQuestion, { color: palette.onSurface }]}>
              {current.question}
            </Text>

            {!!current.code_snippet && (
              <View style={[styles.codeBox, { backgroundColor: palette.codeBg }]}>
                <Text style={[styles.codeText, { color: palette.codeText }]}>
                  {current.code_snippet}
                </Text>
              </View>
            )}

            {!!current.hint && (
              <View style={[styles.hintBox, { backgroundColor: palette.surfaceLow }]}>
                <Ionicons name="bulb-outline" size={16} color={palette.primary} />
                <Text style={{ color: palette.onSurfaceVariant, fontSize: 13, flex: 1, fontStyle: "italic" }}>
                  Gợi ý: {current.hint}
                </Text>
              </View>
            )}

            {studyMode === "quiz" ? (
              <View style={{ gap: 10 }}>
                {current.options.map((opt, idx) => {
                  const answered = lastResult !== null;
                  const isCorrectOpt = idx === current.correct_index;
                  const isChosen = selectedOpt === idx;
                  let bg = palette.surfaceLow;
                  let txt = palette.onSurface;
                  if (answered) {
                    if (isCorrectOpt) {
                      bg = palette.successBg;
                      txt = palette.successText;
                    } else if (isChosen) {
                      bg = palette.surfaceHighest;
                      txt = palette.primary;
                    }
                  }
                  return (
                    <TouchableOpacity
                      key={idx}
                      disabled={answered || submitting}
                      onPress={() => {
                        setSelectedOpt(idx);
                        void handleSubmit(idx === current.correct_index ? 5 : 1, idx);
                      }}
                      style={[styles.optionBtn, { backgroundColor: bg }]}
                    >
                      <Text style={{ color: txt, fontWeight: "800", marginRight: 10 }}>
                        {String.fromCharCode(65 + idx)}.
                      </Text>
                      <Text style={{ color: txt, fontSize: 14, flex: 1 }}>{opt}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            ) : !showAnswer ? (
              <TouchableOpacity onPress={() => setShowAnswer(true)}>
                <LinearGradient
                  colors={[palette.primary, palette.primaryContainer]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.primaryBtn}
                >
                  <Text style={styles.primaryBtnText}>Lật xem đáp án</Text>
                </LinearGradient>
              </TouchableOpacity>
            ) : null}

            {showAnswer && (
              <View style={{ gap: 12 }}>
                <View style={[styles.answerBox, { backgroundColor: palette.surfaceContainer }]}>
                  <Text style={{ color: palette.primary, fontSize: 11, fontWeight: "800", textTransform: "uppercase" }}>
                    Đáp án chuẩn {lastResult ? `· +${lastResult.xp_earned} XP · Ôn sau ${lastResult.interval_days} ngày` : ""}
                  </Text>
                  <Text style={{ color: palette.onSurface, fontSize: 14, lineHeight: 20 }}>
                    {current.answer}
                  </Text>
                </View>

                {lastResult === null ? (
                  <View style={styles.ratingGrid}>
                    {[
                      { label: "Quên", sub: "10p", q: 1, bg: palette.surfaceHighest, fg: palette.primary },
                      { label: "Khó", sub: "12h", q: 3, bg: palette.warningBg, fg: palette.warningText },
                      { label: "Ổn", sub: "1-6d", q: 4, bg: palette.secondaryContainer, fg: palette.onSecondaryContainer },
                      { label: "Dễ", sub: "+30XP", q: 5, bg: palette.primary, fg: "#fff" },
                    ].map((btn) => (
                      <TouchableOpacity
                        key={btn.q}
                        disabled={submitting}
                        onPress={() => void handleSubmit(btn.q)}
                        style={[styles.rateBtn, { backgroundColor: btn.bg }]}
                      >
                        <Text style={{ color: btn.fg, fontWeight: "800", fontSize: 13 }}>{btn.label}</Text>
                        <Text style={{ color: btn.fg, fontSize: 11, opacity: 0.85 }}>{btn.sub}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                ) : (
                  <TouchableOpacity onPress={handleNext}>
                    <LinearGradient
                      colors={[palette.primary, palette.primaryContainer]}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={styles.primaryBtn}
                    >
                      <Text style={styles.primaryBtnText}>
                        {index + 1 >= queue.length ? "Tổng kết phiên học" : "Câu tiếp theo →"}
                      </Text>
                    </LinearGradient>
                  </TouchableOpacity>
                )}
              </View>
            )}
          </View>
        </View>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { padding: 18, paddingBottom: 110, gap: 14 },
  badgePill: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADII.full,
  },
  badgePillText: { fontSize: 12, fontWeight: "700" },
  heading: { fontSize: 26, fontWeight: "800" },
  modeRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  modeBtn: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: RADII.full },
  modeBtnText: { fontSize: 13, fontWeight: "700" },
  catScroll: { flexGrow: 0 },
  catPill: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: RADII.full, marginRight: 8 },
  progressBox: { borderRadius: RADII.md, padding: 14, gap: 8 },
  progressHeader: { flexDirection: "row", justifyContent: "space-between" },
  track: { height: 8, borderRadius: RADII.full, overflow: "hidden" },
  fill: { height: "100%", borderRadius: RADII.full },
  card: {
    borderRadius: RADII.lg,
    padding: 20,
    gap: 14,
    shadowColor: "#4d2126",
    shadowOpacity: 0.06,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3,
  },
  tagRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  tag: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: RADII.full },
  cardQuestion: { fontSize: 19, fontWeight: "700", lineHeight: 26 },
  codeBox: { padding: 12, borderRadius: 12 },
  codeText: { fontFamily: "monospace", fontSize: 12 },
  hintBox: { flexDirection: "row", gap: 8, padding: 12, borderRadius: 12, alignItems: "flex-start" },
  optionBtn: { flexDirection: "row", alignItems: "center", padding: 14, borderRadius: 14 },
  primaryBtn: { paddingVertical: 15, borderRadius: RADII.full, alignItems: "center" },
  primaryBtnText: { color: "#fff", fontWeight: "800", fontSize: 15 },
  answerBox: { padding: 14, borderRadius: 14, gap: 6 },
  ratingGrid: { flexDirection: "row", gap: 8 },
  rateBtn: { flex: 1, paddingVertical: 10, borderRadius: 14, alignItems: "center" },
  doneIcon: { width: 68, height: 68, borderRadius: 34, alignItems: "center", justifyContent: "center" },
});
