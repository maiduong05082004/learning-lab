import React, { useRef, useState } from "react";
import { Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { canEditApiUrl } from "../api/client";
import { getSignOutPromptConfig } from "../auth/signOutPrompt";
import { CraftPalette, RADII } from "../theme/tokens";
import type { ProfileSubView, UserProfile } from "../types";
import { UpgradeGuestCard } from "./UpgradeGuestCard";

interface ProfileScreenProps {
  palette: CraftPalette;
  user: UserProfile;
  onOpenSubView: (view: ProfileSubView) => void;
  onGoAnalyze: () => void;
  onLogout: () => void;
  onUpgraded: (token: string, user: UserProfile) => Promise<void>;
}

export const ProfileScreen: React.FC<ProfileScreenProps> = ({
  palette,
  user,
  onOpenSubView,
  onGoAnalyze,
  onLogout,
  onUpgraded,
}) => {
  const scrollRef = useRef<ScrollView>(null);
  const upgradeCardYRef = useRef(0);
  const [upgradeOpenSignal, setUpgradeOpenSignal] = useState(0);
  const [showSignOutPrompt, setShowSignOutPrompt] = useState(false);

  const promptConfig = getSignOutPromptConfig(user.is_guest);

  const initials =
    user.username
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? "")
      .join("") || "LA";

  const handleKeepProgress = () => {
    setShowSignOutPrompt(false);
    setUpgradeOpenSignal((n) => n + 1);
    requestAnimationFrame(() => {
      scrollRef.current?.scrollTo({ y: Math.max(0, upgradeCardYRef.current - 12), animated: true });
    });
  };

  const handleConfirmLogout = () => {
    setShowSignOutPrompt(false);
    onLogout();
  };

  return (
    <>
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
      {/* Hero Gradient Profile Card */}
      <View style={styles.heroWrap}>
        <LinearGradient
          colors={[palette.primary, palette.primaryContainer]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.heroCard}
        >
          <View style={styles.avatarRing}>
            <Text style={styles.avatarInitials}>{initials}</Text>
          </View>
          <Text style={styles.heroTitle}>{user.title}</Text>
          <Text style={styles.heroSub}>
            {user.username} · {user.is_guest ? "Tài khoản khách" : user.email}
          </Text>
          <View style={styles.levelBadge}>
            <Ionicons name="ribbon" size={14} color="#fff" />
            <Text style={{ color: "#fff", fontWeight: "800", fontSize: 13 }}>
              Cấp độ {user.level}
            </Text>
          </View>
        </LinearGradient>

        {/* Floating XP Progress */}
        <View style={[styles.xpCard, { backgroundColor: palette.glassBg }]}>
          <View style={styles.xpHeader}>
            <Text style={{ color: palette.onSurfaceVariant, fontSize: 10, fontWeight: "800" }}>
              KINH NGHIỆM
            </Text>
            <Text style={{ color: palette.primary, fontSize: 12, fontWeight: "800" }}>
              {user.current_level_xp.toLocaleString()} / {user.next_level_xp.toLocaleString()} XP
            </Text>
          </View>
          <View style={[styles.track, { backgroundColor: palette.surfaceHighest }]}>
            <View
              style={[
                styles.fill,
                { backgroundColor: palette.primary, width: `${user.progress_percent}%` },
              ]}
            />
          </View>
        </View>
      </View>

      {user.is_guest && (
        <View
          onLayout={(e) => {
            upgradeCardYRef.current = e.nativeEvent.layout.y;
          }}
        >
          <UpgradeGuestCard
            palette={palette}
            onUpgraded={onUpgraded}
            openSignal={upgradeOpenSignal}
          />
        </View>
      )}

      {/* Bento Stats */}
      <View style={styles.bentoRow}>
        {[
          { icon: "flame" as const, val: user.streak_days, label: "STREAK" },
          { icon: "medal" as const, val: user.badges_unlocked, label: "HUY CHƯƠNG" },
          { icon: "checkmark-circle" as const, val: user.completed_count, label: "HOÀN THÀNH" },
        ].map((item) => (
          <View key={item.label} style={[styles.bentoCard, { backgroundColor: palette.surfaceLow }]}>
            <Ionicons name={item.icon} size={20} color={palette.primary} />
            <Text style={{ color: palette.onSurface, fontSize: 22, fontWeight: "900" }}>
              {item.val}
            </Text>
            <Text style={{ color: palette.onSurfaceVariant, fontSize: 10, fontWeight: "800" }}>
              {item.label}
            </Text>
          </View>
        ))}
      </View>

      {/* Functional Menu */}
      <View style={{ gap: 12 }}>
        <TouchableOpacity
          onPress={() => onOpenSubView("vault")}
          style={[styles.menuCard, { backgroundColor: palette.surfaceLow }]}
        >
          <View style={[styles.menuIcon, { backgroundColor: palette.surfaceLowest }]}>
            <Ionicons name="archive-outline" size={22} color={palette.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.menuTitle, { color: palette.onSurface }]}>
              My Knowledge Vault ({user.vault_count})
            </Text>
            <Text style={{ color: palette.onSurfaceVariant, fontSize: 12 }}>
              Kho câu hỏi cá nhân
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={palette.outlineVariant} />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => onOpenSubView("library")}
          style={[styles.menuCard, { backgroundColor: palette.surfaceLow }]}
        >
          <View style={[styles.menuIcon, { backgroundColor: palette.surfaceLowest }]}>
            <Ionicons name="library-outline" size={22} color={palette.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.menuTitle, { color: palette.onSurface }]}>Thư viện câu hỏi</Text>
            <Text style={{ color: palette.onSurfaceVariant, fontSize: 12 }}>
              Gói câu hỏi soạn sẵn theo chủ đề, thêm vào Vault để học ngay
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={palette.outlineVariant} />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={onGoAnalyze}
          style={[
            styles.menuCard,
            { backgroundColor: palette.surfaceContainer, overflow: "hidden" },
          ]}
        >
          <View style={[styles.importantTag, { backgroundColor: palette.primary }]}>
            <Text style={{ color: "#fff", fontSize: 9, fontWeight: "900" }}>MỤC QUAN TRỌNG</Text>
          </View>
          <View style={[styles.menuIcon, { backgroundColor: palette.primary }]}>
            <Ionicons name="add-circle" size={22} color="#fff" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.menuTitle, { color: palette.primaryDim }]}>
              Bổ sung câu hỏi học tập
            </Text>
            <Text style={{ color: palette.onSurfaceVariant, fontSize: 12 }}>
              Dán dữ liệu thô để AI xử lý
            </Text>
          </View>
          <Ionicons name="flash" size={20} color={palette.primary} />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => onOpenSubView("history")}
          style={[styles.menuCard, { backgroundColor: palette.surfaceLow }]}
        >
          <View style={[styles.menuIcon, { backgroundColor: palette.surfaceLowest }]}>
            <Ionicons name="time-outline" size={22} color={palette.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.menuTitle, { color: palette.onSurface }]}>Lịch sử học tập</Text>
            <Text style={{ color: palette.onSurfaceVariant, fontSize: 12 }}>
              Xem lại quá trình phát triển
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={palette.outlineVariant} />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => onOpenSubView("settings")}
          style={[styles.menuCard, { backgroundColor: palette.surfaceLow }]}
        >
          <View style={[styles.menuIcon, { backgroundColor: palette.surfaceLowest }]}>
            <Ionicons name="settings-outline" size={22} color={palette.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.menuTitle, { color: palette.onSurface }]}>
              {canEditApiUrl ? "Cài đặt & Kết nối Backend" : "Cài đặt"}
            </Text>
            <Text style={{ color: palette.onSurfaceVariant, fontSize: 12 }}>
              Mục tiêu ngày, giờ nhắc ({user.reminder_time}){canEditApiUrl ? ", URL Server" : ""}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={palette.outlineVariant} />
        </TouchableOpacity>
      </View>

      <TouchableOpacity
        onPress={() => setShowSignOutPrompt(true)}
        style={[styles.logoutBtn, { backgroundColor: palette.surfaceLow }]}
      >
        <Ionicons name="log-out-outline" size={18} color={palette.outline} />
        <Text style={{ color: palette.outline, fontWeight: "700", fontSize: 14 }}>
          Đăng xuất / Đổi tài khoản
        </Text>
      </TouchableOpacity>
    </ScrollView>

    <Modal
      visible={showSignOutPrompt}
      transparent
      animationType="fade"
      onRequestClose={() => setShowSignOutPrompt(false)}
    >
      <View style={styles.modalBackdrop}>
        <View style={[styles.modalCard, { backgroundColor: palette.surfaceLowest }]}>
          <Text style={[styles.modalTitle, { color: palette.primary }]}>{promptConfig.title}</Text>
          <Text style={[styles.modalMessage, { color: palette.onSurfaceVariant }]}>
            {promptConfig.message}
          </Text>

          {promptConfig.keepProgressLabel ? (
            <View style={{ gap: 10, marginTop: 4 }}>
              <TouchableOpacity onPress={handleKeepProgress}>
                <LinearGradient
                  colors={[palette.primary, palette.primaryContainer]}
                  style={styles.modalPrimaryBtn}
                >
                  <Text style={{ color: "#fff", fontWeight: "800", fontSize: 14 }}>
                    {promptConfig.keepProgressLabel}
                  </Text>
                </LinearGradient>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleConfirmLogout}
                style={[styles.modalOutlineBtn, { borderColor: palette.primary }]}
              >
                <Text style={{ color: palette.primary, fontWeight: "800", fontSize: 14 }}>
                  {promptConfig.confirmLabel}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setShowSignOutPrompt(false)}
                style={styles.modalCancelLink}
              >
                <Text style={{ color: palette.outline, fontWeight: "700", fontSize: 13 }}>
                  {promptConfig.cancelLabel}
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={{ flexDirection: "row", gap: 10, marginTop: 4 }}>
              <TouchableOpacity
                onPress={() => setShowSignOutPrompt(false)}
                style={[styles.modalHalfBtn, { backgroundColor: palette.surfaceLow }]}
              >
                <Text style={{ color: palette.onSurface, fontWeight: "700", fontSize: 14 }}>
                  {promptConfig.cancelLabel}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleConfirmLogout}
                style={[styles.modalHalfBtn, { backgroundColor: palette.primary }]}
              >
                <Text style={{ color: "#fff", fontWeight: "800", fontSize: 14 }}>
                  {promptConfig.confirmLabel}
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>
    </Modal>
  </>
  );
};

const styles = StyleSheet.create({
  container: { padding: 18, paddingBottom: 110, gap: 18 },
  heroWrap: { marginBottom: 24 },
  heroCard: {
    borderRadius: RADII.xl,
    padding: 24,
    paddingBottom: 42,
    alignItems: "center",
    gap: 6,
  },
  avatarRing: {
    width: 78,
    height: 78,
    borderRadius: 39,
    backgroundColor: "rgba(255,255,255,0.22)",
    borderWidth: 3,
    borderColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 6,
  },
  avatarInitials: { color: "#fff", fontSize: 26, fontWeight: "900" },
  heroTitle: { color: "#fff", fontSize: 22, fontWeight: "800" },
  heroSub: { color: "rgba(255,255,255,0.85)", fontSize: 12, marginBottom: 4 },
  levelBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(255,255,255,0.2)",
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: RADII.full,
  },
  xpCard: {
    position: "absolute",
    bottom: -22,
    alignSelf: "center",
    width: "86%",
    borderRadius: 18,
    padding: 14,
    gap: 8,
    shadowColor: "#4d2126",
    shadowOpacity: 0.08,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 4,
  },
  xpHeader: { flexDirection: "row", justifyContent: "space-between" },
  track: { height: 8, borderRadius: RADII.full, overflow: "hidden" },
  fill: { height: "100%", borderRadius: RADII.full },
  bentoRow: { flexDirection: "row", gap: 10 },
  bentoCard: {
    flex: 1,
    borderRadius: 18,
    paddingVertical: 14,
    alignItems: "center",
    gap: 4,
  },
  menuCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 16,
    borderRadius: 18,
  },
  menuIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  menuTitle: { fontSize: 15, fontWeight: "700" },
  importantTag: {
    position: "absolute",
    top: 0,
    right: 0,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderBottomLeftRadius: 10,
  },
  logoutBtn: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
    paddingVertical: 15,
    borderRadius: 18,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.48)",
    justifyContent: "center",
    padding: 20,
  },
  modalCard: {
    borderRadius: RADII.lg,
    padding: 20,
    gap: 12,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: "800",
    lineHeight: 23,
  },
  modalMessage: {
    fontSize: 13,
    lineHeight: 20,
  },
  modalPrimaryBtn: {
    borderRadius: RADII.full,
    paddingVertical: 13,
    alignItems: "center",
  },
  modalOutlineBtn: {
    borderWidth: 1.5,
    borderRadius: RADII.full,
    paddingVertical: 12,
    alignItems: "center",
  },
  modalHalfBtn: {
    flex: 1,
    borderRadius: RADII.full,
    paddingVertical: 12,
    alignItems: "center",
  },
  modalCancelLink: {
    alignItems: "center",
    paddingVertical: 6,
  },
});
