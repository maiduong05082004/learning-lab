import React, { useCallback, useEffect, useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { mobileApi } from "../api/client";
import { CraftPalette, RADII } from "../theme/tokens";
import type { QuestionItem } from "../types";
import { SubHeader } from "./SubHeader";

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
    <ScrollView
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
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

const styles = StyleSheet.create({
  container: { padding: 18, paddingBottom: 110, gap: 12 },
  card: { borderRadius: RADII.lg, padding: 18, gap: 12 },
  input: { borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14 },
  smallBtn: { borderRadius: 14, paddingHorizontal: 16, justifyContent: "center" },
  cta: { borderRadius: RADII.full, paddingVertical: 14, alignItems: "center" },
});
