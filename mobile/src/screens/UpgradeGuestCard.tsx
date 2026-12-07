import React, { useEffect, useState } from "react";
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { mobileApi } from "../api/client";
import { CraftPalette, RADII } from "../theme/tokens";
import type { UserProfile } from "../types";

interface UpgradeGuestCardProps {
  palette: CraftPalette;
  onUpgraded: (token: string, user: UserProfile) => Promise<void>;
  openSignal?: number;
}

/** Shown to guests: turns the guest into a real account in place, so no progress is lost. */
export const UpgradeGuestCard: React.FC<UpgradeGuestCardProps> = ({
  palette,
  onUpgraded,
  openSignal = 0,
}) => {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (openSignal > 0) {
      setOpen(true);
    }
  }, [openSignal]);
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSubmit = async () => {
    if (saving) return;
    const problem =
      username.trim().length < 2
        ? "Tên cần ít nhất 2 ký tự"
        : !email.includes("@")
          ? "Email không hợp lệ"
          : password.length < 6
            ? "Mật khẩu cần ít nhất 6 ký tự"
            : "";
    setError(problem);
    if (problem) return;
    setSaving(true);
    try {
      const res = await mobileApi.upgradeGuest({ email, username, password });
      await onUpgraded(res.access_token, res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể tạo tài khoản");
    } finally {
      setSaving(false);
    }
  };

  const inputStyle = [styles.input, { backgroundColor: palette.surfaceLowest, color: palette.onSurface }];

  return (
    <View style={[styles.card, { backgroundColor: palette.secondaryContainer }]}>
      <View style={styles.header}>
        <Ionicons name="cloud-upload" size={22} color={palette.primary} />
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={{ color: palette.onSecondaryContainer, fontWeight: "800", fontSize: 15 }}>
            Lưu tiến độ học
          </Text>
          <Text style={{ color: palette.onSecondaryContainer, fontSize: 12, lineHeight: 18 }}>
            Bạn đang dùng tài khoản khách. Tài khoản khách bị xoá sau 7 ngày nếu chưa học, hoặc sau 90
            ngày không hoạt động. Tạo tài khoản để giữ toàn bộ thẻ, XP và chuỗi ngày học, và đăng nhập trên máy
            khác.
          </Text>
        </View>
      </View>

      {!open ? (
        <TouchableOpacity onPress={() => setOpen(true)}>
          <LinearGradient colors={[palette.primary, palette.primaryContainer]} style={styles.cta}>
            <Text style={styles.ctaText}>Tạo tài khoản, giữ tiến độ</Text>
          </LinearGradient>
        </TouchableOpacity>
      ) : (
        <View style={{ gap: 10 }}>
          <TextInput
            value={username}
            onChangeText={setUsername}
            placeholder="Tên của bạn"
            placeholderTextColor={palette.outline}
            style={inputStyle}
          />
          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder="Email"
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            placeholderTextColor={palette.outline}
            style={inputStyle}
          />
          <TextInput
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoComplete="new-password"
            placeholder="Mật khẩu (tối thiểu 6 ký tự)"
            placeholderTextColor={palette.outline}
            style={inputStyle}
          />
          {!!error && <Text style={{ color: palette.primary, fontWeight: "700" }}>{error}</Text>}
          <TouchableOpacity onPress={() => void handleSubmit()} disabled={saving}>
            <LinearGradient
              colors={[palette.primary, palette.primaryContainer]}
              style={[styles.cta, saving && { opacity: 0.6 }]}
            >
              <Text style={styles.ctaText}>{saving ? "Đang lưu..." : "Lưu tài khoản"}</Text>
            </LinearGradient>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setOpen(false)} style={{ alignItems: "center", paddingVertical: 4 }}>
            <Text style={{ color: palette.onSecondaryContainer, fontSize: 12 }}>Để sau</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: { borderRadius: RADII.lg, padding: 18, gap: 14 },
  header: { flexDirection: "row", gap: 12, alignItems: "flex-start" },
  input: { borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14 },
  cta: { borderRadius: RADII.full, paddingVertical: 14, alignItems: "center" },
  ctaText: { color: "#fff", fontWeight: "800" },
});
