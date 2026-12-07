import React, { useRef, useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { mobileApi } from "../api/client";
import { runExclusive } from "../hooks/exclusive";
import { CraftPalette, RADII } from "../theme/tokens";
import type { UserProfile } from "../types";

export const AuthScreen: React.FC<{
  palette: CraftPalette;
  onAuthenticated: (token: string, user: UserProfile) => void;
}> = ({ palette, onAuthenticated }) => {
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const busyLock = useRef(false);
  const [busy, setBusy] = useState<"submit" | "demo" | null>(null);

  // One request at a time for the whole form: a double tap would otherwise create two guests, or show
  // "Email đã được đăng ký" right after a successful sign-up.
  const exclusive = (kind: "submit" | "demo", action: () => Promise<void>) =>
    runExclusive(busyLock, async () => {
      setBusy(kind);
      try {
        await action();
      } finally {
        setBusy(null);
      }
    });

  const handleSubmit = () =>
    exclusive("submit", async () => {
      setError("");
      try {
        const account = { email, username, password, title: "Laravel Architect" };
        const res = !isRegister
          ? await mobileApi.login(email, password)
          : await mobileApi.register(account);
        onAuthenticated(res.access_token, res.user);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Đăng nhập thất bại");
      }
    });

  const handleDemo = () =>
    exclusive("demo", async () => {
      setError("");
      try {
        const res = await mobileApi.guestLogin();
        onAuthenticated(res.access_token, res.user);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Không thể tạo tài khoản khách");
      }
    });

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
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

        <TouchableOpacity onPress={() => void handleSubmit()} disabled={busy !== null}>
          <LinearGradient
            colors={[palette.primary, palette.primaryContainer]}
            style={[styles.cta, busy !== null && { opacity: 0.6 }]}
          >
            <Text style={{ color: "#fff", fontWeight: "800" }}>
              {busy === "submit" ? "Đang xử lý..." : isRegister ? "Đăng ký" : "Đăng nhập"}
            </Text>
          </LinearGradient>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => void handleDemo()}
          disabled={busy !== null}
          style={[styles.cta, { backgroundColor: palette.secondaryContainer }, busy !== null && { opacity: 0.6 }]}
        >
          <Text style={{ color: palette.onSecondaryContainer, fontWeight: "800" }}>
            {busy === "demo" ? "Đang tạo tài khoản khách..." : "Dùng thử không cần đăng ký"}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => setIsRegister((v) => !v)} disabled={busy !== null}>
          <Text style={{ color: palette.onSurfaceVariant, textAlign: "center", fontWeight: "700" }}>
            {isRegister ? "Đã có tài khoản? Đăng nhập" : "Chưa có tài khoản? Đăng ký"}
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { padding: 18, paddingBottom: 110, gap: 12 },
  card: { borderRadius: RADII.lg, padding: 18, gap: 12 },
  input: { borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14 },
  cta: { borderRadius: RADII.full, paddingVertical: 14, alignItems: "center" },
});
