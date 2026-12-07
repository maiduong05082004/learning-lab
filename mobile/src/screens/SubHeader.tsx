import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { CraftPalette } from "../theme/tokens";

export const SubHeader: React.FC<{ title: string; onBack: () => void; palette: CraftPalette }> = ({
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

const styles = StyleSheet.create({
  subHeader: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 4 },
  backBtn: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  subTitle: { fontSize: 20, fontWeight: "800" },
});
