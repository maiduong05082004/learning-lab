import React, { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { mobileApi } from "../api/client";
import { runExclusive } from "../hooks/exclusive";
import { CraftPalette, RADII } from "../theme/tokens";
import type { ContentPack } from "../types";
import { SubHeader } from "./SubHeader";

type IconName = React.ComponentProps<typeof Ionicons>["name"];

const PACK_ICONS: Record<string, IconName> = {
  "php-basics": "code-slash-outline",
  oop: "shapes-outline",
  solid: "construct-outline",
  laravel: "cube-outline",
  sql: "server-outline",
  "design-patterns": "git-network-outline",
};

interface Notice {
  packId: string;
  text: string;
  isError: boolean;
}

function installLabel(pack: ContentPack): string {
  const missing = pack.question_count - pack.installed_count;
  if (missing <= 0) return "Đã có đủ trong Vault";
  return pack.installed_count > 0 ? `Thêm ${missing} câu còn thiếu` : `Thêm ${pack.question_count} câu vào Vault`;
}

export const LibraryScreen: React.FC<{
  palette: CraftPalette;
  onBack: () => void;
  onVaultChanged: () => void;
  onGoLearn: () => void;
}> = ({ palette, onBack, onVaultChanged, onGoLearn }) => {
  const [packs, setPacks] = useState<ContentPack[] | null>(null);
  const [loadError, setLoadError] = useState("");
  const [installing, setInstalling] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const busyLock = useRef(false);

  const load = useCallback(async () => {
    setLoadError("");
    try {
      const res = await mobileApi.listPacks();
      setPacks(res.items);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Không tải được thư viện");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const install = (pack: ContentPack) =>
    runExclusive(busyLock, async () => {
      setInstalling(pack.id);
      setNotice(null);
      try {
        const res = await mobileApi.installPack(pack.id);
        setPacks((prev) => prev?.map((p) => (p.id === res.pack.id ? res.pack : p)) ?? prev);
        const badges = res.unlocked_badges.map((b) => b.name).join(", ");
        setNotice({
          packId: pack.id,
          text: `Đã thêm ${res.added} câu vào Vault.${badges ? ` Mở khoá huy hiệu: ${badges}.` : ""}`,
          isError: false,
        });
        onVaultChanged();
      } catch (err) {
        setNotice({ packId: pack.id, text: err instanceof Error ? err.message : "Thêm gói thất bại", isError: true });
      } finally {
        setInstalling(null);
      }
    });

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      <SubHeader title="Thư viện câu hỏi" onBack={onBack} palette={palette} />
      <Text style={{ color: palette.onSurfaceVariant, fontSize: 13 }}>
        Thêm gói câu hỏi có sẵn vào Vault để học ngay.
      </Text>

      {loadError ? (
        <View style={[styles.card, { backgroundColor: palette.surfaceContainer }]}>
          <Text style={{ color: palette.primary, fontWeight: "700" }}>{loadError}</Text>
          <TouchableOpacity onPress={() => void load()}>
            <Text style={{ color: palette.primary, fontWeight: "800", textDecorationLine: "underline" }}>Thử lại</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {!packs && !loadError ? <ActivityIndicator color={palette.primary} style={{ marginTop: 24 }} /> : null}

      {packs?.map((pack) => {
        const complete = pack.installed_count >= pack.question_count;
        const percent = Math.round((pack.installed_count / pack.question_count) * 100);
        const disabled = complete || installing !== null;
        const packNotice = notice?.packId === pack.id ? notice : null;
        return (
          <View key={pack.id} style={[styles.card, { backgroundColor: palette.surfaceLow }]}>
            <View style={styles.headRow}>
              <View style={[styles.icon, { backgroundColor: palette.surfaceLowest }]}>
                <Ionicons name={PACK_ICONS[pack.id] ?? "library-outline"} size={22} color={palette.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.title, { color: palette.onSurface }]}>{pack.title}</Text>
                <Text style={[styles.category, { color: palette.primary }]}>{pack.category.toUpperCase()}</Text>
              </View>
            </View>
            <Text style={{ color: palette.onSurfaceVariant, fontSize: 13, lineHeight: 19 }}>{pack.description}</Text>

            <View style={{ gap: 6 }}>
              <View style={styles.progressRow}>
                <Text style={[styles.progressText, { color: palette.onSurfaceVariant }]}>Đã có trong Vault</Text>
                <Text style={[styles.progressText, { color: palette.onSurfaceVariant }]}>
                  {pack.installed_count}/{pack.question_count} câu
                </Text>
              </View>
              <View style={[styles.track, { backgroundColor: palette.surfaceContainer }]}>
                <View style={[styles.fill, { width: `${percent}%`, backgroundColor: palette.primary }]} />
              </View>
            </View>

            {packNotice ? (
              <View
                style={[
                  styles.notice,
                  { backgroundColor: packNotice.isError ? palette.surfaceContainer : palette.secondaryContainer },
                ]}
              >
                <Text
                  style={{
                    flex: 1,
                    fontSize: 13,
                    fontWeight: "700",
                    color: packNotice.isError ? palette.primary : palette.onSecondaryContainer,
                  }}
                >
                  {packNotice.text}
                </Text>
                {!packNotice.isError ? (
                  <TouchableOpacity onPress={onGoLearn}>
                    <Text style={{ color: palette.onSecondaryContainer, fontWeight: "900", textDecorationLine: "underline" }}>
                      Học ngay
                    </Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            ) : null}

            <TouchableOpacity
              onPress={() => void install(pack)}
              disabled={disabled}
              style={{ opacity: !complete && installing !== null ? 0.6 : 1 }}
            >
              {complete ? (
                <View style={[styles.button, { backgroundColor: palette.surfaceContainer }]}>
                  <Text style={[styles.buttonText, { color: palette.onSurfaceVariant }]}>{installLabel(pack)}</Text>
                </View>
              ) : (
                <LinearGradient
                  colors={[palette.primary, palette.primaryContainer]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.button}
                >
                  <Text style={[styles.buttonText, { color: "#fff" }]}>
                    {installing === pack.id ? "Đang thêm..." : installLabel(pack)}
                  </Text>
                </LinearGradient>
              )}
            </TouchableOpacity>
          </View>
        );
      })}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { padding: 18, paddingBottom: 110, gap: 12 },
  card: { borderRadius: RADII.lg, padding: 18, gap: 12 },
  headRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  icon: { width: 44, height: 44, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  title: { fontSize: 17, fontWeight: "800" },
  category: { fontSize: 10, fontWeight: "800", letterSpacing: 0.6, marginTop: 2 },
  progressRow: { flexDirection: "row", justifyContent: "space-between" },
  progressText: { fontSize: 12, fontWeight: "700" },
  track: { height: 8, borderRadius: RADII.full, overflow: "hidden" },
  fill: { height: "100%", borderRadius: RADII.full },
  notice: { flexDirection: "row", alignItems: "center", gap: 10, borderRadius: RADII.md, padding: 12 },
  button: { borderRadius: RADII.full, paddingVertical: 14, alignItems: "center" },
  buttonText: { fontSize: 14, fontWeight: "800" },
});
