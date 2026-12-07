import React, { useEffect, useState } from "react";
import {
  Linking,
  Modal,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import {
  canEditApiUrl,
  getApiBaseUrl,
  mobileApi,
  setApiBaseUrl,
} from "../api/client";
import { CraftPalette, RADII } from "../theme/tokens";
import type { UserProfile } from "../types";
import { SubHeader } from "./SubHeader";

const PRIVACY_URL = (process.env.EXPO_PUBLIC_PRIVACY_URL ?? "").trim();

export const SettingsScreen: React.FC<{
  palette: CraftPalette;
  user: UserProfile;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onBack: () => void;
  onUpdated: (u: UserProfile) => void;
  onAccountDeleted: () => void;
}> = ({ palette, user, darkMode, onToggleDarkMode, onBack, onUpdated, onAccountDeleted }) => {
  const [username, setUsername] = useState(user.username);
  const [title, setTitle] = useState(user.title);
  const [dailyGoal, setDailyGoal] = useState(String(user.daily_goal));
  const [reminderTime, setReminderTime] = useState(user.reminder_time);
  const [reminderEnabled, setReminderEnabled] = useState(user.reminder_enabled);
  const [apiUrl, setApiUrl] = useState("");
  const [savedMsg, setSavedMsg] = useState("");
  const [saveError, setSaveError] = useState("");

  const [showPrivacy, setShowPrivacy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [deleting, setDeleting] = useState(false);

  const isGuest = user.is_guest;

  useEffect(() => {
    if (canEditApiUrl) void getApiBaseUrl().then(setApiUrl);
  }, []);

  const handleSave = async () => {
    setSavedMsg("");
    setSaveError("");
    try {
      if (canEditApiUrl && apiUrl.trim()) {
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
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : "Không lưu được cài đặt");
    }
  };

  const handleDeleteAccount = async () => {
    setDeleteError("");
    if (!isGuest && !deletePassword) {
      setDeleteError("Vui lòng nhập mật khẩu để xác nhận xoá tài khoản");
      return;
    }
    setDeleting(true);
    try {
      await mobileApi.deleteAccount(isGuest ? undefined : deletePassword);
      onAccountDeleted();
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : "Không thể xoá tài khoản");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      <SubHeader
        title={canEditApiUrl ? "Cài đặt & Server" : "Cài đặt"}
        onBack={onBack}
        palette={palette}
      />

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

        {canEditApiUrl && (
          <>
            <Text style={[styles.label, { color: palette.onSurfaceVariant }]}>
              BACKEND API URL (Emulator: 10.0.2.2:8000 | Điện thoại thật: IP LAN máy tính)
            </Text>
            <TextInput
              value={apiUrl}
              onChangeText={setApiUrl}
              autoCapitalize="none"
              style={[styles.input, { backgroundColor: palette.surfaceLow, color: palette.onSurface }]}
            />
          </>
        )}

        {!!savedMsg && (
          <Text style={{ color: palette.successText, fontWeight: "700", fontSize: 13 }}>
            {savedMsg}
          </Text>
        )}
        {!!saveError && (
          <Text style={{ color: palette.primary, fontWeight: "700", fontSize: 13 }}>{saveError}</Text>
        )}

        <TouchableOpacity onPress={() => void handleSave()}>
          <LinearGradient colors={[palette.primary, palette.primaryContainer]} style={styles.cta}>
            <Text style={{ color: "#fff", fontWeight: "800" }}>Lưu thay đổi</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>

      <View style={[styles.card, { backgroundColor: palette.surfaceLowest }]}>
        <TouchableOpacity
          onPress={() => setShowPrivacy(true)}
          style={styles.switchRow}
        >
          <View style={{ flex: 1, paddingRight: 12 }}>
            <Text style={{ color: palette.onSurface, fontWeight: "700", fontSize: 14 }}>
              Chính sách quyền riêng tư
            </Text>
            <Text style={{ color: palette.onSurfaceVariant, fontSize: 12 }}>
              Xem dữ liệu thu thập và cách Analyzer xử lý nội dung
            </Text>
          </View>
          <Text style={{ color: palette.primary, fontWeight: "800", fontSize: 13 }}>Xem</Text>
        </TouchableOpacity>

        <View style={[styles.divider, { backgroundColor: palette.surfaceContainer }]} />

        {!confirmDelete ? (
          <View style={styles.switchRow}>
            <View style={{ flex: 1, paddingRight: 12 }}>
              <Text style={{ color: palette.primary, fontWeight: "800", fontSize: 14 }}>
                Xoá tài khoản
              </Text>
              <Text style={{ color: palette.onSurfaceVariant, fontSize: 12 }}>
                Xoá vĩnh viễn tài khoản và toàn bộ dữ liệu học tập
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => {
                setConfirmDelete(true);
                setDeleteError("");
                setDeletePassword("");
              }}
              style={[styles.dangerOutlineBtn, { borderColor: palette.primary }]}
            >
              <Text style={{ color: palette.primary, fontWeight: "800", fontSize: 12 }}>
                Xoá tài khoản
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={[styles.confirmBox, { backgroundColor: palette.surfaceLow }]}>
            <Text style={{ color: palette.primary, fontWeight: "800", fontSize: 14 }}>
              Xác nhận xoá vĩnh viễn tài khoản
            </Text>
            <Text style={{ color: palette.onSurfaceVariant, fontSize: 12 }}>
              Hành động này không thể hoàn tác. Toàn bộ câu hỏi, tiến độ SM-2 và lịch sử học sẽ bị xoá.
            </Text>
            {!isGuest ? (
              <TextInput
                value={deletePassword}
                onChangeText={setDeletePassword}
                secureTextEntry
                placeholder="Nhập lại mật khẩu để xác nhận"
                placeholderTextColor={palette.outline}
                style={[styles.input, { backgroundColor: palette.surfaceLowest, color: palette.onSurface }]}
              />
            ) : (
              <Text style={{ color: palette.onSurfaceVariant, fontSize: 12, fontStyle: "italic" }}>
                Tài khoản khách không cần nhập mật khẩu.
              </Text>
            )}
            {!!deleteError && (
              <Text style={{ color: palette.primary, fontWeight: "700", fontSize: 12 }}>
                {deleteError}
              </Text>
            )}
            <View style={{ flexDirection: "row", gap: 10 }}>
              <TouchableOpacity
                disabled={deleting}
                onPress={() => {
                  setConfirmDelete(false);
                  setDeleteError("");
                  setDeletePassword("");
                }}
                style={[styles.halfBtn, { backgroundColor: palette.surfaceLowest }]}
              >
                <Text style={{ color: palette.onSurface, fontWeight: "700", fontSize: 13 }}>Huỷ</Text>
              </TouchableOpacity>
              <TouchableOpacity
                disabled={deleting}
                onPress={() => void handleDeleteAccount()}
                style={[styles.halfBtn, { backgroundColor: palette.primary, opacity: deleting ? 0.6 : 1 }]}
              >
                <Text style={{ color: "#fff", fontWeight: "800", fontSize: 13 }}>
                  {deleting ? "Đang xoá..." : "Xác nhận xoá"}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </View>

      <Modal visible={showPrivacy} animationType="slide" onRequestClose={() => setShowPrivacy(false)}>
        <ScrollView
          style={{ flex: 1, backgroundColor: palette.surface }}
          contentContainerStyle={{ padding: 20, paddingTop: 48, paddingBottom: 40, gap: 14 }}
        >
          <Text style={{ color: palette.primary, fontSize: 22, fontWeight: "800" }}>
            Chính sách quyền riêng tư
          </Text>
          <Text style={{ color: palette.onSurfaceVariant, fontSize: 13 }}>
            Learning Lab — Nền tảng học PHP, Laravel, SOLID, OOP &amp; SQL
          </Text>

          <View style={[styles.card, { backgroundColor: palette.surfaceLowest }]}>
            <Text style={{ color: palette.primary, fontWeight: "800", fontSize: 15 }}>
              1. Dữ liệu thu thập
            </Text>
            <Text style={{ color: palette.onSurface, fontSize: 13, lineHeight: 20 }}>
              • Tài khoản: Email, tên hiển thị, danh hiệu và mật khẩu (băm PBKDF2-HMAC-SHA256); hoặc tài khoản khách ẩn danh (guest-*), tự động xoá sau 7 ngày nếu chưa học lần nào hoặc sau 90 ngày không hoạt động.{"\n"}
              • Tiến độ SM-2: Câu hỏi cá nhân, lịch sử ôn tập, XP, cấp độ, chuỗi ngày học, huy chương và giờ nhắc ôn tập.{"\n"}
              • Ghi chú/mã nguồn: Nội dung bạn dán vào Analyzer để tạo câu hỏi.
            </Text>
          </View>

          <View style={[styles.card, { backgroundColor: palette.surfaceLowest }]}>
            <Text style={{ color: palette.primary, fontWeight: "800", fontSize: 15 }}>
              2. Analyzer &amp; AI bên thứ ba
            </Text>
            <Text style={{ color: palette.onSurface, fontSize: 13, lineHeight: 20 }}>
              Mặc định bộ phân tích tích hợp xử lý trực tiếp trên máy chủ Learning Lab. Khi máy chủ bật API key cho Google Gemini hoặc OpenAI, đoạn ghi chú/code gửi vào Analyzer có thể được chuyển tới Gemini/OpenAI để tạo câu hỏi. Mật khẩu và email không bao giờ được gửi tới các dịch vụ này.
            </Text>
          </View>

          <View style={[styles.card, { backgroundColor: palette.surfaceLowest }]}>
            <Text style={{ color: palette.primary, fontWeight: "800", fontSize: 15 }}>
              3. Quyền xoá tài khoản
            </Text>
            <Text style={{ color: palette.onSurface, fontSize: 13, lineHeight: 20 }}>
              Bạn có thể xoá vĩnh viễn tài khoản và toàn bộ dữ liệu liên quan bất kỳ lúc nào tại Cài đặt → Xoá tài khoản. Bạn không thể khôi phục dữ liệu đã xoá; bản sao lưu tự động của máy chủ còn giữ tối đa 14 ngày rồi tự xoá.
            </Text>
          </View>

          {!!PRIVACY_URL && (
            <TouchableOpacity
              onPress={() => void Linking.openURL(PRIVACY_URL)}
              style={[styles.cta, { backgroundColor: palette.secondaryContainer }]}
            >
              <Text style={{ color: palette.onSecondaryContainer, fontWeight: "800" }}>
                Mở bản web (privacy.html)
              </Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity onPress={() => setShowPrivacy(false)}>
            <LinearGradient colors={[palette.primary, palette.primaryContainer]} style={styles.cta}>
              <Text style={{ color: "#fff", fontWeight: "800" }}>Đóng</Text>
            </LinearGradient>
          </TouchableOpacity>
        </ScrollView>
      </Modal>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { padding: 18, paddingBottom: 110, gap: 12 },
  card: { borderRadius: RADII.lg, padding: 18, gap: 12 },
  input: { borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14 },
  cta: { borderRadius: RADII.full, paddingVertical: 14, alignItems: "center" },
  switchRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  label: { fontSize: 11, fontWeight: "800", marginTop: 4 },
  divider: { height: 1, marginVertical: 4 },
  dangerOutlineBtn: { borderWidth: 1.5, borderRadius: RADII.full, paddingHorizontal: 14, paddingVertical: 8 },
  confirmBox: { borderRadius: 16, padding: 14, gap: 10 },
  halfBtn: { flex: 1, borderRadius: RADII.full, paddingVertical: 11, alignItems: "center" },
});
