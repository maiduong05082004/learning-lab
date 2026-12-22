import React, { useEffect, useRef, useState } from "react";
import { BackHandler, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { mobileApi } from "../api/client";
import { runExclusive } from "../hooks/exclusive";
import {
  GOAL_CHOICES,
  ONBOARDING_STEPS as STEPS,
  REMINDER_TIMES,
  acceptsStepTap,
  finishPayload,
  initialGoal,
  previousStep,
  topicsForPacks,
} from "../onboarding/onboardingPlan";
import { CraftPalette, RADII } from "../theme/tokens";
import type { ContentPack, UserProfile } from "../types";

export const OnboardingScreen: React.FC<{
  palette: CraftPalette;
  user: UserProfile;
  /** Called with the saved profile; reminder is set when the learner chose one, so the app can ask for permission. */
  onDone: (user: UserProfile, reminder: { enabled: boolean; time: string } | null) => void;
  /** For a guest who already has an account: drops this new guest and opens the sign-in form. */
  onSignIn?: () => Promise<void>;
}> = ({ palette, user, onDone, onSignIn }) => {
  const [stepIndex, setStepIndex] = useState(0);
  const [packs, setPacks] = useState<ContentPack[] | null>(null);
  const [packsFailed, setPacksFailed] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [goal, setGoal] = useState(initialGoal(user.daily_goal));
  const [reminderOn, setReminderOn] = useState(true);
  const [reminderTime, setReminderTime] = useState(REMINDER_TIMES.includes(user.reminder_time) ? user.reminder_time : "20:00");
  const [busy, setBusy] = useState<"install" | "finish" | "signin" | null>(null);
  const [error, setError] = useState("");
  const busyLock = useRef(false);
  const stepChangedAt = useRef(0);
  const step = STEPS[stepIndex];

  useEffect(() => {
    mobileApi
      .listPacks()
      .then((res) => setPacks(res.items))
      .catch(() => {
        setPacks([]);
        setPacksFailed(true);
      });
  }, []);

  const goToStep = (index: number) => {
    stepChangedAt.current = Date.now();
    setStepIndex(index);
  };

  // Android Back walks back through the steps; on the first step the app's own handler runs (it leaves the app).
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      const prev = previousStep(stepIndex);
      if (prev === null) return false;
      if (busy === null) goToStep(prev);
      return true;
    });
    return () => sub.remove();
  }, [stepIndex, busy]);

  const exclusive = (kind: "install" | "finish" | "signin", action: () => Promise<void>) =>
    runExclusive(busyLock, async () => {
      setBusy(kind);
      setError("");
      try {
        await action();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Có lỗi xảy ra, vui lòng thử lại");
      } finally {
        setBusy(null);
      }
    });

  const toggle = (id: string) =>
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const next = () => {
    if (!acceptsStepTap(stepChangedAt.current, Date.now())) return;
    if (step === "topics") {
      void exclusive("install", async () => {
        for (const id of selected) await mobileApi.installPack(id);
        goToStep(1);
      });
    } else if (step === "goal") {
      goToStep(2);
    } else {
      const reminder = { enabled: reminderOn, time: reminderTime };
      void exclusive("finish", async () => {
        const saved = await mobileApi.updateProfile(
          finishPayload({ topics: topicsForPacks(packs ?? [], selected), dailyGoal: goal, reminder })
        );
        onDone(saved, reminder);
      });
    }
  };

  const skip = () =>
    void exclusive("finish", async () => {
      onDone(await mobileApi.updateProfile({ onboarded: true }), null);
    });

  const choiceStyle = (on: boolean) => [
    styles.choice,
    { backgroundColor: on ? palette.surfaceLowest : palette.surfaceLow, borderColor: on ? palette.primary : "transparent" },
  ];

  const primaryLabel =
    busy === "install"
      ? "Đang thêm câu hỏi..."
      : busy === "finish"
        ? "Đang lưu..."
        : step === "topics"
          ? selected.length > 0
            ? `Thêm ${selected.length} chủ đề và tiếp tục`
            : "Tiếp tục, chưa chọn chủ đề"
          : step === "goal"
            ? "Tiếp tục"
            : "Bắt đầu học";

  return (
    <View style={{ flex: 1 }}>
      <View style={styles.header}>
        <View style={styles.dots}>
          {STEPS.map((s, i) => (
            <View
              key={s}
              style={[
                styles.dot,
                { width: i === stepIndex ? 28 : 8, backgroundColor: i === stepIndex ? palette.primary : palette.surfaceHigh },
              ]}
            />
          ))}
          <Text style={{ color: palette.onSurfaceVariant, fontSize: 12, fontWeight: "700", marginLeft: 6 }}>
            Bước {stepIndex + 1}/{STEPS.length}
          </Text>
        </View>
        <TouchableOpacity onPress={skip} disabled={busy !== null} hitSlop={12} style={styles.skipBtn}>
          <Text style={{ color: palette.onSurfaceVariant, fontWeight: "800", opacity: busy ? 0.5 : 1 }}>Bỏ qua</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        {step === "topics" ? (
          <>
            <Text style={[styles.heading, { color: palette.onSurface }]}>Chào {user.username}! Bạn muốn học gì?</Text>
            <Text style={[styles.sub, { color: palette.onSurfaceVariant }]}>
              Chọn một hoặc nhiều chủ đề. Các gói có số câu riêng và sẽ được thêm vào Vault để học ngay.
            </Text>
            {user.is_guest && onSignIn ? (
              <TouchableOpacity
                onPress={() => void exclusive("signin", onSignIn)}
                disabled={busy !== null}
                hitSlop={8}
                accessibilityRole="link"
                style={styles.signInRow}
              >
                <Text style={{ color: palette.onSurfaceVariant, fontSize: 14 }}>
                  Đã có tài khoản?{" "}
                  <Text style={{ color: palette.primary, fontWeight: "800", opacity: busy ? 0.5 : 1 }}>
                    {busy === "signin" ? "Đang mở đăng nhập..." : "Đăng nhập"}
                  </Text>
                </Text>
              </TouchableOpacity>
            ) : null}
            {packsFailed ? (
              <Text style={{ color: palette.primary, fontWeight: "700" }}>
                Chưa tải được danh sách chủ đề. Bạn vẫn học được với các câu có sẵn, và thêm chủ đề sau trong Profile →
                Thư viện câu hỏi.
              </Text>
            ) : null}
            {packs?.slice().sort((a, b) => Number(b.id === "vinuni-ai-sprint") - Number(a.id === "vinuni-ai-sprint")).map((pack) => {
              const on = selected.includes(pack.id);
              return (
                <TouchableOpacity
                  key={pack.id}
                  onPress={() => toggle(pack.id)}
                  disabled={busy !== null}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  style={choiceStyle(on)}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.choiceTitle, { color: palette.onSurface }]}>{pack.title} · {pack.question_count} câu</Text>
                    <Text style={{ color: palette.onSurfaceVariant, fontSize: 12, marginTop: 2 }}>{pack.description}</Text>
                  </View>
                  <Ionicons
                    name={on ? "checkmark-circle" : "ellipse-outline"}
                    size={24}
                    color={on ? palette.primary : palette.outlineVariant}
                  />
                </TouchableOpacity>
              );
            })}
          </>
        ) : step === "goal" ? (
          <>
            <Text style={[styles.heading, { color: palette.onSurface }]}>Mỗi ngày bạn muốn ôn bao nhiêu câu?</Text>
            <Text style={[styles.sub, { color: palette.onSurfaceVariant }]}>
              Học đều mỗi ngày giúp giữ chuỗi ngày học. Bạn đổi được mục tiêu này trong Cài đặt.
            </Text>
            {GOAL_CHOICES.map((g) => (
              <TouchableOpacity
                key={g.value}
                onPress={() => setGoal(g.value)}
                accessibilityRole="radio"
                accessibilityState={{ checked: goal === g.value }}
                style={choiceStyle(goal === g.value)}
              >
                <Text style={[styles.goalValue, { color: palette.primary }]}>{g.value}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.choiceTitle, { color: palette.onSurface }]}>{g.label}</Text>
                  <Text style={{ color: palette.onSurfaceVariant, fontSize: 12 }}>{g.hint}</Text>
                </View>
              </TouchableOpacity>
            ))}
          </>
        ) : (
          <>
            <Text style={[styles.heading, { color: palette.onSurface }]}>Nhắc ôn tập mỗi ngày?</Text>
            <Text style={[styles.sub, { color: palette.onSurfaceVariant }]}>
              Một thông báo mỗi ngày vào giờ bạn chọn, kèm số câu đến hạn. Điện thoại sẽ hỏi quyền gửi thông báo.
            </Text>
            <View style={styles.timeGrid}>
              {REMINDER_TIMES.map((t) => {
                const on = reminderOn && reminderTime === t;
                return (
                  <TouchableOpacity
                    key={t}
                    onPress={() => {
                      setReminderOn(true);
                      setReminderTime(t);
                    }}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: on }}
                    style={[choiceStyle(on), styles.timeChip]}
                  >
                    <Text style={[styles.choiceTitle, { color: on ? palette.primary : palette.onSurface }]}>{t}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <TouchableOpacity
              onPress={() => setReminderOn(false)}
              accessibilityRole="radio"
              accessibilityState={{ checked: !reminderOn }}
              style={choiceStyle(!reminderOn)}
            >
              <Text style={[styles.choiceTitle, { color: palette.onSurface }]}>Không cần nhắc</Text>
            </TouchableOpacity>
          </>
        )}

        {error ? <Text style={{ color: palette.primary, fontWeight: "700" }}>{error}</Text> : null}
      </ScrollView>

      <View style={styles.footer}>
        {stepIndex > 0 ? (
          <TouchableOpacity
            onPress={() => {
              const prev = previousStep(stepIndex);
              if (prev !== null && acceptsStepTap(stepChangedAt.current, Date.now())) goToStep(prev);
            }}
            disabled={busy !== null}
            style={[styles.backBtn, { backgroundColor: palette.surfaceLow }]}
          >
            <Text style={{ color: palette.onSurface, fontWeight: "800" }}>Quay lại</Text>
          </TouchableOpacity>
        ) : null}
        <TouchableOpacity onPress={next} disabled={busy !== null} style={{ flex: 1, opacity: busy ? 0.6 : 1 }}>
          <LinearGradient
            colors={[palette.primary, palette.primaryContainer]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.primaryBtn}
          >
            <Text style={styles.primaryText}>{primaryLabel}</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 18, paddingVertical: 12 },
  dots: { flexDirection: "row", alignItems: "center", gap: 6 },
  skipBtn: { paddingVertical: 6, paddingHorizontal: 4 },
  dot: { height: 8, borderRadius: RADII.full },
  body: { padding: 18, paddingBottom: 24, gap: 12 },
  heading: { fontSize: 26, fontWeight: "900", lineHeight: 32 },
  sub: { fontSize: 14, lineHeight: 20, marginBottom: 4 },
  signInRow: { alignSelf: "flex-start", paddingVertical: 4, marginTop: -4 },
  choice: { flexDirection: "row", alignItems: "center", gap: 14, borderRadius: RADII.lg, padding: 16, borderWidth: 2 },
  choiceTitle: { fontSize: 16, fontWeight: "800" },
  goalValue: { fontSize: 28, fontWeight: "900", width: 44, textAlign: "center" },
  timeGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  timeChip: { flexGrow: 1, flexBasis: "40%", justifyContent: "center" },
  footer: { flexDirection: "row", gap: 10, paddingHorizontal: 18, paddingTop: 8, paddingBottom: 24 },
  backBtn: { borderRadius: RADII.full, paddingHorizontal: 20, justifyContent: "center" },
  primaryBtn: { borderRadius: RADII.full, paddingVertical: 15, alignItems: "center" },
  primaryText: { color: "#fff", fontSize: 15, fontWeight: "800" },
});
