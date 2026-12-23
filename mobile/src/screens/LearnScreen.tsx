import React, { useCallback, useEffect, useRef, useState } from "react";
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
import { ApiError, mobileApi } from "../api/client";
import { createGradeLock } from "../learn/gradeLock";
import { answerFeedback } from "../learn/haptics";
import { goalProgress, summarizeSession, type GoalProgress, type SessionAnswer } from "../learn/sessionSummary";
import { CARD_SHADOW, CraftPalette, RADII } from "../theme/tokens";
import { SPRINT_CATEGORY, VinuniSprint, type SprintDay } from "./VinuniSprint";
import type { QuestionItem, StudyAnswerResponse } from "../types";
import { SessionSummary } from "./SessionSummary";
import { StudyCard } from "./StudyCard";

interface LearnScreenProps {
  palette: CraftPalette;
  initialCategory?: string;
  onStudyProgress: () => void;
  onGoAnalyze: () => void;
  /** Opens Profile → Thư viện câu hỏi; the empty Learn screen offers it before the AI analyzer. */
  onOpenLibrary?: () => void;
}

const CATEGORIES = [
  "All",
  "AI Thực chiến",
  "SOLID Principles",
  "PHP Basics",
  "Laravel Advanced",
  "Database & SQL",
  "OOP & Design Patterns",
  "Algorithms",
  "Next.js & React",
  "Toán phổ thông",
  "Giải tích",
  "Xác suất – Thống kê",
  "Đại số tuyến tính",
  "Custom Notes",
];

export const LearnScreen: React.FC<LearnScreenProps> = ({
  palette,
  initialCategory = "All",
  onStudyProgress,
  onGoAnalyze,
  onOpenLibrary,
}) => {
  const [studyMode, setStudyMode] = useState<"flashcard" | "quiz">("flashcard");
  const [queueFilter, setQueueFilter] = useState<"due" | "all" | "weak">(initialCategory === SPRINT_CATEGORY ? "all" : "due");
  const [category, setCategory] = useState<string>(initialCategory);
  const [sprintDay, setSprintDay] = useState<SprintDay>("22/12");
  const isMock = category === SPRINT_CATEGORY && sprintDay === "25/12" && queueFilter === "all";
  const selectCategory = (cat: string) => { setCategory(cat); if (cat === SPRINT_CATEGORY) { setQueueFilter("all"); if (sprintDay === "25/12") setStudyMode("quiz"); } };
  const selectSprintDay = (day: SprintDay) => { setSprintDay(day); setQueueFilter("all"); setStudyMode(day === "25/12" ? "quiz" : "flashcard"); };
  const [queue, setQueue] = useState<QuestionItem[]>([]);
  const [dueCount, setDueCount] = useState<number>(0);
  const [index, setIndex] = useState<number>(0);
  const [showAnswer, setShowAnswer] = useState<boolean>(false);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [lastResult, setLastResult] = useState<StudyAnswerResponse | null>(null);
  const [answers, setAnswers] = useState<SessionAnswer[]>([]);
  const [sessionDone, setSessionDone] = useState<boolean>(false);
  const [goal, setGoal] = useState<GoalProgress | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [canSkipCard, setCanSkipCard] = useState<boolean>(false);
  const [gradeLock] = useState(createGradeLock);
  // Bumped by every loadQueue: an answer or queue that comes back after the round changed is dropped (review P13 N1).
  const roundRef = useRef(0);
  const [startedAt, setStartedAt] = useState<number>(() => Date.now());
  const [finishedAt, setFinishedAt] = useState<number>(() => Date.now());

  const loadQueue = useCallback(async () => {
    const round = ++roundRef.current;
    setLoading(true);
    // An answer of the old round may still be on its way: it no longer locks or disables any card (the card is hidden
    // while the queue loads, and stays usable if loading fails).
    gradeLock.release();
    setSubmitting(false);
    setSubmitError(null);
    setCanSkipCard(false);
    try {
      const res = await mobileApi.getStudyQueue({ mode: queueFilter, category, limit: category === SPRINT_CATEGORY && sprintDay === "25/12" && queueFilter === "all" ? 40 : 10, topic_prefix: category === SPRINT_CATEGORY ? sprintDay + " · " : undefined });
      if (round !== roundRef.current) return;
      setQueue(res.items);
      setDueCount(res.due_count);
      setIndex(0);
      setShowAnswer(false);
      setSelectedOpt(null);
      setLastResult(null);
      setSessionDone(false);
      setAnswers([]);
      setGoal(null);
      setStartedAt(Date.now());
    } finally {
      if (round === roundRef.current) setLoading(false);
    }
  }, [queueFilter, category, sprintDay, gradeLock]);

  useEffect(() => {
    void loadQueue();
  }, [loadQueue]);

  const current = queue[index];

  // Callers take gradeLock first: each card on screen sends one answer, whatever the taps and React's render timing.
  const sendAnswer = async (card: QuestionItem, quality: number, optIdx?: number) => {
    setSubmitting(true);
    setSubmitError(null);
    setCanSkipCard(false);
    const round = roundRef.current;
    let graded = false;
    try {
      const res = await mobileApi.submitAnswer({
        question_id: card.id,
        quality,
        selected_option_index: optIdx,
        mode: queueFilter === "due" ? "due_review" : isMock ? "quiz" : studyMode,
      });
      // The server counted the answer even if the round has changed since: refresh XP and the due count (review P13 N6).
      if (!isMock) onStudyProgress();
      if (round !== roundRef.current) return;
      graded = true;
      if (!isMock) answerFeedback(res.is_correct);
      setLastResult(res);
      setShowAnswer(!isMock);
      const nextAnswers = [...answers, { question: card, correct: res.is_correct, xp: res.xp_earned, selectedIndex: optIdx }];
      setAnswers(nextAnswers);

      // Record the session after the last card. Not awaited: the next round must not wait for it to finish.
      if (index + 1 >= queue.length) {
        const now = Date.now();
        setFinishedAt(now);
        const summary = summarizeSession(nextAnswers, 0);
        mobileApi
          .completeSession({
            mode: queueFilter === "due" ? "due_review" : isMock ? "quiz" : studyMode,
            category,
            total_questions: summary.total,
            correct_count: summary.correct,
            xp_earned: summary.xp,
            duration_seconds: Math.max(5, Math.round((now - startedAt) / 1000)),
          })
          .catch(() => undefined);
      }
    } catch (err) {
      if (round === roundRef.current) {
        if (optIdx !== undefined) setSelectedOpt(null);
        if (err instanceof ApiError && err.status === 401) {
          setSubmitError("Phiên đăng nhập đã hết hạn, hãy mở lại ứng dụng hoặc đăng nhập lại");
          setCanSkipCard(false);
        } else if (err instanceof ApiError && err.status >= 400 && err.status < 500) {
          setSubmitError(err.message || "Không gửi được câu trả lời");
          setCanSkipCard(true);
        } else {
          setSubmitError("Không gửi được, thử lại");
          setCanSkipCard(false);
        }
      }
    } finally {
      // A new round has reset the lock and `submitting` when it started.
      if (round === roundRef.current) {
        gradeLock.settle(graded);
        setSubmitting(false);
      }
    }
  };

  const handleSubmit = (quality: number) => {
    if (!current || !gradeLock.take()) return;
    void sendAnswer(current, quality);
  };

  // Same guard as the web: a second option tapped while the first is being sent changes nothing (review P13 N4).
  const chooseOption = (idx: number) => {
    if (!current || lastResult !== null || !gradeLock.take()) return;
    setSelectedOpt(idx);
    void sendAnswer(current, idx === current.correct_index ? 5 : 1, idx);
  };

  const handleNext = () => {
    setSubmitError(null);
    setCanSkipCard(false);
    if (index + 1 >= queue.length) {
      if (lastResult === null) setFinishedAt(Date.now());
      if (isMock) onStudyProgress();
      setSessionDone(true);
      mobileApi
        .getStatsOverview()
        .then((stats) => setGoal(goalProgress(stats.today_reviews, stats.daily_goal)))
        .catch(() => setGoal(null));
      return;
    }
    gradeLock.release();
    setIndex((i) => i + 1);
    setShowAnswer(false);
    setSelectedOpt(null);
    setLastResult(null);
  };

  const sessionXp = answers.reduce((sum, a) => sum + a.xp, 0);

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
              disabled={isMock && m === "flashcard"}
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
            {queueFilter === "weak" ? "Đang ôn câu sai" : queueFilter === "due" ? "Ưu tiên đến hạn" : "Tất cả"}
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
              onPress={() => selectCategory(cat)}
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

      {category === SPRINT_CATEGORY && <><VinuniSprint palette={palette} day={sprintDay} onSelect={selectSprintDay} />
        <TouchableOpacity style={[styles.secondaryBtn, { backgroundColor: palette.secondaryContainer }]} onPress={() => { setQueueFilter(queueFilter === "weak" ? "all" : "weak"); setStudyMode("quiz"); }}><Text style={{ color: palette.onSecondaryContainer, fontWeight: "800" }}>{queueFilter === "weak" ? "Quay lại học toàn bộ" : "Ôn câu từng sai trong ngày"}</Text></TouchableOpacity></>}

      {loading ? (
        <View style={[styles.card, { backgroundColor: palette.surfaceLow }]}>
          <ActivityIndicator color={palette.primary} />
        </View>
      ) : queue.length === 0 ? (
        <View style={[styles.card, { backgroundColor: palette.surfaceLow, alignItems: "center" }]}>
          <Ionicons name="book-outline" size={40} color={palette.primary} />
          <Text style={[styles.emptyTitle, { color: palette.onSurface }]}>{queueFilter === "weak" ? "Chưa có câu từng sai trong ngày" : "Chưa có câu hỏi ở chủ đề này"}</Text>
          <Text style={{ color: palette.onSurfaceVariant, textAlign: "center", fontSize: 13 }}>
            Thêm một gói câu hỏi có sẵn, hoặc để AI tạo câu hỏi từ ghi chú của bạn.
          </Text>
          {onOpenLibrary ? (
            <TouchableOpacity onPress={onOpenLibrary} style={{ width: "100%" }}>
              <LinearGradient
                colors={[palette.primary, palette.primaryContainer]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.primaryBtn}
              >
                <Text style={styles.primaryBtnText}>Thêm gói câu hỏi</Text>
              </LinearGradient>
            </TouchableOpacity>
          ) : null}
          <TouchableOpacity
            onPress={onGoAnalyze}
            style={[styles.secondaryBtn, { backgroundColor: palette.secondaryContainer }]}
          >
            <Text style={{ color: palette.onSecondaryContainer, fontWeight: "800" }}>Tạo câu hỏi bằng AI</Text>
          </TouchableOpacity>
        </View>
      ) : sessionDone ? (
        <SessionSummary
          palette={palette}
          summary={summarizeSession(answers, (finishedAt - startedAt) / 1000)}
          goal={goal}
          sprintMock={isMock}
          onRestart={() => void loadQueue()}
          onGoAnalyze={onGoAnalyze}
        />
      ) : (
        <View style={{ gap: 14 }}>
          <View style={[styles.progressBox, { backgroundColor: palette.surfaceLow }]}>
            <View style={styles.progressHeader}>
              <Text style={{ color: palette.onSurfaceVariant, fontSize: 12, fontWeight: "700" }}>
                Câu {index + 1} / {queue.length}
              </Text>
              <Text style={{ color: palette.primary, fontSize: 12, fontWeight: "800" }}>{isMock ? "Kết quả ở cuối đề" : `+${sessionXp} XP`}</Text>
            </View>
            <View style={[styles.track, { backgroundColor: palette.surfaceHighest }]}>
              <View
                style={[
                  styles.fill,
                  { backgroundColor: palette.primary, width: `${Math.round(((index + 1) / queue.length) * 100)}%` },
                ]}
              />
            </View>
          </View>

          {submitError ? (
            <View
              accessibilityRole="alert"
              style={[styles.errorBanner, { backgroundColor: palette.surfaceHighest }]}
            >
              <Ionicons name="alert-circle-outline" size={18} color={palette.primary} />
              <Text style={[styles.errorBannerText, { color: palette.primary }]}>
                {submitError}
              </Text>
              {canSkipCard ? (
                <TouchableOpacity onPress={handleNext}>
                  <Text style={[styles.skipLink, { color: palette.primary }]}>Sang câu tiếp</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          ) : null}

          <StudyCard
            palette={palette}
            question={current}
            mode={isMock ? "quiz" : studyMode}
            deferFeedback={isMock}
            showAnswer={showAnswer}
            selectedOpt={selectedOpt}
            lastResult={lastResult}
            submitting={submitting}
            nextLabel={index + 1 >= queue.length ? "Tổng kết phiên học" : "Câu tiếp theo →"}
            onFlip={() => setShowAnswer(true)}
            onChoose={chooseOption}
            onRate={handleSubmit}
            onNext={handleNext}
          />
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
  card: { borderRadius: RADII.lg, padding: 20, gap: 14, ...CARD_SHADOW },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: RADII.md,
  },
  errorBannerText: { fontSize: 13, fontWeight: "700", flex: 1 },
  skipLink: { fontSize: 13, fontWeight: "800", textDecorationLine: "underline" },
  emptyTitle: { fontSize: 19, fontWeight: "700", lineHeight: 26, textAlign: "center" },
  primaryBtn: { paddingVertical: 15, borderRadius: RADII.full, alignItems: "center" },
  primaryBtnText: { color: "#fff", fontWeight: "800", fontSize: 15 },
  secondaryBtn: { width: "100%", paddingVertical: 13, borderRadius: RADII.full, alignItems: "center" },
});
