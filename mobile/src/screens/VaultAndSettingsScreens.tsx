import React, { useCallback, useEffect, useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { getApiBaseUrl, mobileApi, setApiBaseUrl } from "../api/client";
import { CraftPalette, RADII } from "../theme/tokens";
import type { QuestionItem, StudySessionRecord, UserProfile } from "../types";

const SubHeader: React.FC<{ title: string; onBack: () => void; palette: CraftPalette }> = ({
  title,
  onBack,
  palette,
}) => (
  <View style={styles.subHeader}>
    <TouchableOpacity
      onPress={onBack}
      style={[styles.backBtn, { backgroundColor: palette.surfaceLow }]}
    >
      <Ionicons name="arrow-back" size={20} color={palette.onSurface} />
    </TouchableOpacity>
    <Text style={[styles.subTitle, { color: palette.onSurface }]}>{title}</Text>
  </View>
);

export const VaultScreen: React.FC<{
  palette: CraftPalette;
  onBack: () => void;
  onVaultChanged: () => void;
}> = ({ palette, onBack, onVaultChanged }) => {
  const [items, setItems] = useState<QuestionItem[]>([]);
  const [search, setSearch] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [category, setCategory] = useState("Laravel Advanced");

  const load = useCallback(async () => {
    const res = await mobileApi.listQuestions({ search });
    setItems(res.items);
  }, [search]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleAdd = async () => {
    if (!question.trim() || !answer.trim()) return;
    await mobileApi.createQuestion({
      category,
      topic_tag: category.split(" ")[0] || "Tech",
      question,
      hint: "",
      answer,
    });
    setQuestion("");
    setAnswer("");
    setShowAdd(false);
    await load();
    onVaultChanged();
  };

  const handleDelete = async (id: number) => {
    await mobileApi.deleteQuestion(id);
    await load();
    onVaultChanged();
  };

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      <SubHeader title={`My Knowledge Vault (${items.length})`} onBack={onBack} palette={palette} />

      <View style={{ flexDirection: "row", gap: 8 }}>
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Tìm kiếm câu hỏi..."
          placeholderTextColor={palette.outline}
          style={[styles.input, { flex: 1, backgroundColor: palette.surfaceLowest, color: palette.onSurface }]}
        />
        <TouchableOpacity
          onPress={() => setShowAdd((v) => !v)}
          style={[styles.smallBtn, { backgroundColor: palette.primary }]}
        >
          <Text style={{ color: "#fff", fontWeight: "800" }}>{showAdd ? "Đóng" : "+ Thêm"}</Text>
        </TouchableOpacity>
      </View>

      {showAdd && (
        <View style={[styles.card, { backgroundColor: palette.surfaceLowest }]}>
          <TextInput
            value={category}
            onChangeText={setCategory}
            placeholder="Chủ đề"
            placeholderTextColor={palette.outline}
            style={[styles.input, { backgroundColor: palette.surfaceLow, color: palette.onSurface }]}
          />
          <TextInput
            value={question}
            onChangeText={setQuestion}
            placeholder="Nội dung câu hỏi..."
            placeholderTextColor={palette.outline}
            style={[styles.input, { backgroundColor: palette.surfaceLow, color: palette.onSurface }]}
          />
          <TextInput
            multiline
            value={answer}
            onChangeText={setAnswer}
            placeholder="Đáp án chi tiết..."
            placeholderTextColor={palette.outline}
            style={[styles.input, { minHeight: 80, backgroundColor: palette.surfaceLow, color: palette.onSurface }]}
          />
          <TouchableOpacity onPress={() => void handleAdd()}>
            <LinearGradient
              colors={[palette.primary, palette.primaryContainer]}
              style={styles.cta}
            >
              <Text style={{ color: "#fff", fontWeight: "800" }}>Lưu vào kho</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      )}

      {items.map((item) => (
        <View key={item.id} style={[styles.card, { backgroundColor: palette.surfaceLow }]}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Text style={{ color: palette.primary, fontSize: 11, fontWeight: "800" }}>
              {item.category} · {item.topic_tag}
            </Text>
            <TouchableOpacity onPress={() => void handleDelete(item.id)}>
              <Ionicons name="trash-outline" size={18} color={palette.outline} />
            </TouchableOpacity>
          </View>
          <Text style={{ color: palette.onSurface, fontSize: 15, fontWeight: "700" }}>
            {item.question}
          </Text>
          <Text style={{ color: palette.onSurfaceVariant, fontSize: 13 }}>{item.answer}</Text>
        </View>
      ))}
    </ScrollView>
  );
};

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

export const SettingsScreen: React.FC<{
  palette: CraftPalette;
  user: UserProfile;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onBack: () => void;
  onUpdated: (u: UserProfile) => void;
}> = ({ palette, user, darkMode, onToggleDarkMode, onBack, onUpdated }) => {
  const [username, setUsername] = useState(user.username);
  const [title, setTitle] = useState(user.title);
  const [dailyGoal, setDailyGoal] = useState(String(user.daily_goal));
  const [reminderTime, setReminderTime] = useState(user.reminder_time);
  const [reminderEnabled, setReminderEnabled] = useState(user.reminder_enabled);
  const [apiUrl, setApiUrl] = useState("");
  const [savedMsg, setSavedMsg] = useState("");

  useEffect(() => {
    void getApiBaseUrl().then(setApiUrl);
  }, []);

  const handleSave = async () => {
    if (apiUrl.trim()) {
      await setApiBaseUrl(apiUrl);
    }
    const updated = await mobileApi.updateProfile({
      username,
      title,
      daily_goal: Math.max(1, Number(dailyGoal) || 10),
      reminder_time: reminderTime,
      reminder_enabled: reminderEnabled,
    });
    onUpdated(updated);
    setSavedMsg("Đã lưu cài đặt thành công!");
  };

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      <SubHeader title="Cài đặt & Server" onBack={onBack} palette={palette} />
      <View style={[styles.card, { backgroundColor: palette.surfaceLowest }]}>
        <View style={styles.switchRow}>
          <Text style={{ color: palette.onSurface, fontWeight: "700" }}>Giao diện tối (Dark Mode)</Text>
          <Switch value={darkMode} onValueChange={onToggleDarkMode} />
        </View>

        <Text style={[styles.label, { color: palette.onSurfaceVariant }]}>TÊN HIỂN THỊ</Text>
        <TextInput
          value={username}
          onChangeText={setUsername}
          style={[styles.input, { backgroundColor: palette.surfaceLow, color: palette.onSurface }]}
        />

        <Text style={[styles.label, { color: palette.onSurfaceVariant }]}>DANH HIỆU</Text>
        <TextInput
          value={title}
          onChangeText={setTitle}
          style={[styles.input, { backgroundColor: palette.surfaceLow, color: palette.onSurface }]}
        />

        <Text style={[styles.label, { color: palette.onSurfaceVariant }]}>MỤC TIÊU CÂU/NGÀY</Text>
        <TextInput
          keyboardType="numeric"
          value={dailyGoal}
          onChangeText={setDailyGoal}
          style={[styles.input, { backgroundColor: palette.surfaceLow, color: palette.onSurface }]}
        />

        <Text style={[styles.label, { color: palette.onSurfaceVariant }]}>GIỜ NHẮC ÔN TẬP (HH:MM)</Text>
        <TextInput
          value={reminderTime}
          onChangeText={setReminderTime}
          style={[styles.input, { backgroundColor: palette.surfaceLow, color: palette.onSurface }]}
        />

        <View style={styles.switchRow}>
          <Text style={{ color: palette.onSurface, fontWeight: "700" }}>Bật nhắc lịch học tập</Text>
          <Switch value={reminderEnabled} onValueChange={setReminderEnabled} />
        </View>

        <Text style={[styles.label, { color: palette.onSurfaceVariant }]}>
          BACKEND API URL (Emulator: 10.0.2.2:8000 | Điện thoại thật: IP LAN máy tính)
        </Text>
        <TextInput
          value={apiUrl}
          onChangeText={setApiUrl}
          autoCapitalize="none"
          style={[styles.input, { backgroundColor: palette.surfaceLow, color: palette.onSurface }]}
        />

        {!!savedMsg && (
          <Text style={{ color: palette.successText, fontWeight: "700", fontSize: 13 }}>
            {savedMsg}
          </Text>
        )}

        <TouchableOpacity onPress={() => void handleSave()}>
          <LinearGradient colors={[palette.primary, palette.primaryContainer]} style={styles.cta}>
            <Text style={{ color: "#fff", fontWeight: "800" }}>Lưu thay đổi</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

export const AuthScreen: React.FC<{
  palette: CraftPalette;
  onAuthenticated: (token: string, user: UserProfile) => void;
  onCancel?: () => void;
}> = ({ palette, onAuthenticated, onCancel }) => {
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async () => {
    setError("");
    try {
      const res = isRegister
        ? await mobileApi.register({ email, username, password, title: "Laravel Architect" })
        : await mobileApi.login(email, password);
      onAuthenticated(res.access_token, res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Đăng nhập thất bại");
    }
  };

  const handleDemo = async () => {
    const res = await mobileApi.guestLogin();
    onAuthenticated(res.access_token, res.user);
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={[styles.card, { backgroundColor: palette.surfaceLowest }]}>
        <Text style={{ color: palette.primary, fontSize: 22, fontWeight: "800", textAlign: "center" }}>
          {isRegister ? "Tạo tài khoản mới" : "Đăng nhập Learning Lab"}
        </Text>

        {isRegister && (
          <TextInput
            value={username}
            onChangeText={setUsername}
            placeholder="Tên của bạn"
            placeholderTextColor={palette.outline}
            style={[styles.input, { backgroundColor: palette.surfaceLow, color: palette.onSurface }]}
          />
        )}
        <TextInput
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
          placeholder="Email"
          placeholderTextColor={palette.outline}
          style={[styles.input, { backgroundColor: palette.surfaceLow, color: palette.onSurface }]}
        />
        <TextInput
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          placeholder="Mật khẩu"
          placeholderTextColor={palette.outline}
          style={[styles.input, { backgroundColor: palette.surfaceLow, color: palette.onSurface }]}
        />

        {!!error && <Text style={{ color: palette.primary, fontWeight: "700" }}>{error}</Text>}

        <TouchableOpacity onPress={() => void handleSubmit()}>
          <LinearGradient colors={[palette.primary, palette.primaryContainer]} style={styles.cta}>
            <Text style={{ color: "#fff", fontWeight: "800" }}>
              {isRegister ? "Đăng ký" : "Đăng nhập"}
            </Text>
          </LinearGradient>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => void handleDemo()}
          style={[styles.cta, { backgroundColor: palette.secondaryContainer }]}
        >
          <Text style={{ color: palette.onSecondaryContainer, fontWeight: "800" }}>
            Vào nhanh tài khoản Demo
          </Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => setIsRegister((v) => !v)}>
          <Text style={{ color: palette.onSurfaceVariant, textAlign: "center", fontWeight: "700" }}>
            {isRegister ? "Đã có tài khoản? Đăng nhập" : "Chưa có tài khoản? Đăng ký"}
          </Text>
        </TouchableOpacity>

        {onCancel && (
          <TouchableOpacity onPress={onCancel}>
            <Text style={{ color: palette.outline, textAlign: "center" }}>Quay lại</Text>
          </TouchableOpacity>
        )}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { padding: 18, paddingBottom: 110, gap: 12 },
  subHeader: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 4 },
  backBtn: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  subTitle: { fontSize: 20, fontWeight: "800" },
  card: { borderRadius: RADII.lg, padding: 18, gap: 12 },
  input: { borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14 },
  smallBtn: { borderRadius: 14, paddingHorizontal: 16, justifyContent: "center" },
  cta: { borderRadius: RADII.full, paddingVertical: 14, alignItems: "center" },
  xpPill: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: RADII.full },
  switchRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  label: { fontSize: 11, fontWeight: "800", marginTop: 4 },
});
