import React, { useState } from "react";
import { SPRINT_CATEGORY } from "./VinuniSprint";
import { Alert, Linking, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { CARD_SHADOW, CraftPalette, RADII } from "../theme/tokens";
import type { QuestionItem, StudyAnswerResponse } from "../types";

const RATINGS = [
  { label: "Quên", sub: "10p", q: 1 },
  { label: "Khó", sub: "12h", q: 3 },
  { label: "Ổn", sub: "1-6d", q: 4 },
  { label: "Dễ", sub: "+30XP", q: 5 },
] as const;

interface StudyCardProps {
  palette: CraftPalette;
  question: QuestionItem;
  mode: "flashcard" | "quiz";
  showAnswer: boolean;
  deferFeedback?: boolean;
  selectedOpt: number | null;
  lastResult: StudyAnswerResponse | null;
  submitting: boolean;
  nextLabel: string;
  /** Review of wrong cards: flip only, no rating and nothing sent to the server. */
  practice?: boolean;
  onFlip: () => void;
  onChoose: (optionIndex: number) => void;
  onRate: (quality: number) => void;
  onNext: () => void;
}

export const StudyCard: React.FC<StudyCardProps> = ({
  palette,
  question,
  mode,
  showAnswer,
  deferFeedback = false,
  selectedOpt,
  lastResult,
  submitting,
  nextLabel,
  practice = false,
  onFlip,
  onChoose,
  onRate,
  onNext,
}) => {
  const ratingColors: Record<number, { bg: string; fg: string }> = {
    1: { bg: palette.surfaceHighest, fg: palette.primary },
    3: { bg: palette.warningBg, fg: palette.warningText },
    4: { bg: palette.secondaryContainer, fg: palette.onSecondaryContainer },
    5: { bg: palette.primary, fg: "#fff" },
  };
  const graded = practice || lastResult !== null;
  const [hintFor, setHintFor] = useState<number | null>(null);
  const sprint = question.category === SPRINT_CATEGORY;
  const [sourceLabel, sourceUrl] = (question.source_excerpt || "").split("\n");

  const gradientButton = (label: string, onPress: () => void) => (
    <TouchableOpacity onPress={onPress}>
      <LinearGradient
        colors={[palette.primary, palette.primaryContainer]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.primaryBtn}
      >
        <Text style={styles.primaryBtnText}>{label}</Text>
      </LinearGradient>
    </TouchableOpacity>
  );

  return (
    <View style={[styles.card, { backgroundColor: palette.surfaceLowest }]}>
      <View style={styles.tagRow}>
        <View style={[styles.tag, { backgroundColor: palette.surfaceContainer }]}>
          <Text style={{ color: palette.primary, fontSize: 11, fontWeight: "800" }}>{question.category}</Text>
        </View>
        <View style={[styles.tag, { backgroundColor: palette.secondaryContainer }]}>
          <Text style={{ color: palette.onSecondaryContainer, fontSize: 11, fontWeight: "700" }}>{question.topic_tag}</Text>
        </View>
      </View>

      <Text style={[styles.cardQuestion, { color: palette.onSurface }]}>{question.question}</Text>

      {!!question.code_snippet && (
        <View style={[styles.codeBox, { backgroundColor: palette.codeBg }]}>
          <Text style={[styles.codeText, { color: palette.codeText }]}>{question.code_snippet}</Text>
        </View>
      )}

      {!!question.hint && sprint && !showAnswer && hintFor !== question.id && (
        <TouchableOpacity onPress={() => setHintFor(question.id)} accessibilityRole="button">
          <Text style={{ color: palette.primary, fontWeight: "800", textDecorationLine: "underline" }}>Hiện gợi ý</Text>
        </TouchableOpacity>
      )}
      {!!question.hint && (!sprint || hintFor === question.id) && (
        <View style={[styles.hintBox, { backgroundColor: palette.surfaceLow }]}>
          <Ionicons name="bulb-outline" size={16} color={palette.primary} />
          <Text style={{ color: palette.onSurfaceVariant, fontSize: 13, flex: 1, fontStyle: "italic" }}>
            Gợi ý: {question.hint}
          </Text>
        </View>
      )}

      {mode === "quiz" && !practice ? (
        <View style={{ gap: 10 }}>
          {question.options.map((opt, idx) => {
            const answered = lastResult !== null;
            let bg = palette.surfaceLow;
            let txt = palette.onSurface;
            if (answered && !deferFeedback && idx === question.correct_index) {
              bg = palette.successBg;
              txt = palette.successText;
            } else if (answered && selectedOpt === idx) {
              bg = palette.surfaceHighest;
              txt = palette.primary;
            }
            return (
              <TouchableOpacity
                key={idx}
                disabled={answered || submitting}
                onPress={() => onChoose(idx)}
                style={[styles.optionBtn, { backgroundColor: bg }]}
              >
                <Text style={{ color: txt, fontWeight: "800", marginRight: 10 }}>{String.fromCharCode(65 + idx)}.</Text>
                <Text style={{ color: txt, fontSize: 14, flex: 1 }}>{opt}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      ) : !showAnswer ? (
        gradientButton("Lật xem đáp án", onFlip)
      ) : null}

      {deferFeedback && lastResult && gradientButton(nextLabel, onNext)}
      {showAnswer && !deferFeedback && (
        <View style={{ gap: 12 }}>
          <View style={[styles.answerBox, { backgroundColor: palette.surfaceContainer }]}>
            <Text style={{ color: palette.primary, fontSize: 11, fontWeight: "800", textTransform: "uppercase" }}>
              Đáp án chuẩn {lastResult && !practice ? `· +${lastResult.xp_earned} XP · Ôn sau ${lastResult.interval_days} ngày` : ""}
            </Text>
            <Text style={{ color: palette.onSurface, fontSize: 14, lineHeight: 20 }}>{question.answer}</Text>
            {sprint && selectedOpt !== null && (lastResult || practice) && (
              <Text style={{ color: palette.onSurface, fontSize: 13 }}>Bạn chọn: {question.options[selectedOpt]} · Đáp án: {question.options[question.correct_index]}</Text>
            )}
            {sprint && !!sourceLabel && (
              <View style={{ gap: 6 }}>
                <Text style={{ color: palette.onSurfaceVariant, fontSize: 12 }}>{sourceLabel}</Text>
                {!!sourceUrl && /^https:\/\/(developers\.google\.com|docs\.python\.org|openstax\.org)\//.test(sourceUrl) && (
                  <TouchableOpacity accessibilityRole="link" onPress={() => void Linking.openURL(sourceUrl).catch(() => Alert.alert("Không mở được nguồn", sourceUrl))}>
                    <Text style={{ color: palette.primary, textDecorationLine: "underline", fontWeight: "800" }}>Mở đúng mục tài liệu</Text>
                  </TouchableOpacity>
                )}
              </View>
            )}
          </View>

          {graded ? (
            gradientButton(nextLabel, onNext)
          ) : (
            <View style={styles.ratingGrid}>
              {RATINGS.map((btn) => (
                <TouchableOpacity
                  key={btn.q}
                  disabled={submitting}
                  onPress={() => onRate(btn.q)}
                  style={[styles.rateBtn, { backgroundColor: ratingColors[btn.q].bg }]}
                >
                  <Text style={{ color: ratingColors[btn.q].fg, fontWeight: "800", fontSize: 13 }}>{btn.label}</Text>
                  <Text style={{ color: ratingColors[btn.q].fg, fontSize: 11, opacity: 0.85 }}>{btn.sub}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: { borderRadius: RADII.lg, padding: 20, gap: 14, ...CARD_SHADOW },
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
});
