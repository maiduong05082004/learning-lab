import React, { useState } from "react";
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
import type { AnalyzedCardDraft } from "../types";

interface AnalyzeScreenProps {
  palette: CraftPalette;
  onVaultUpdated: () => void;
}

const SAMPLE_CODE = `class OrderController extends Controller {
  public function __construct(private PaymentGateway $gateway) {}
  // SOLID Single Responsibility & Laravel Service Container DI
  public function store(StoreOrderRequest $request) {
    return Order::with('items')->paginate(15);
  }
}`;

export const AnalyzeScreen: React.FC<AnalyzeScreenProps> = ({ palette, onVaultUpdated }) => {
  const [rawText, setRawText] = useState("");
  const [cards, setCards] = useState<AnalyzedCardDraft[]>([]);
  const [savedIndexes, setSavedIndexes] = useState<Set<number>>(new Set());
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const handleAnalyze = async () => {
    if (rawText.trim().length < 10) {
      setMessage("Vui lòng nhập ít nhất 10 ký tự kiến thức PHP/Laravel/SOLID.");
      return;
    }
    setLoading(true);
    setMessage("");
    try {
      const res = await mobileApi.analyzeContent({ raw_text: rawText, max_questions: 5 });
      setCards(res.cards);
      setSavedIndexes(new Set());
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Phân tích thất bại");
    } finally {
      setLoading(false);
    }
  };

  const handleSaveOne = async (card: AnalyzedCardDraft, idx: number) => {
    if (savedIndexes.has(idx)) return;
    await mobileApi.bulkSaveCards([card]);
    setSavedIndexes((prev) => new Set(prev).add(idx));
    setMessage(`Đã lưu "${card.topic_tag}" vào My Knowledge Vault.`);
    onVaultUpdated();
  };

  const handleSaveAll = async () => {
    const pending = cards.filter((_, idx) => !savedIndexes.has(idx));
    if (!pending.length) return;
    await mobileApi.bulkSaveCards(pending);
    setSavedIndexes(new Set(cards.map((_, idx) => idx)));
    setMessage(`Đã lưu ${pending.length} câu hỏi vào My Knowledge Vault!`);
    onVaultUpdated();
  };

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={[styles.heroTitle, { color: palette.onSurface }]}>
        Tạo câu hỏi từ <Text style={{ color: palette.primary }}>dữ liệu</Text> của bạn
      </Text>
      <Text style={{ color: palette.onSurfaceVariant, fontSize: 14, lineHeight: 20 }}>
        Dán nội dung PHP, Laravel hoặc SOLID để AI tự động trích xuất câu hỏi ôn tập thông minh.
      </Text>

      <View style={[styles.card, { backgroundColor: palette.surfaceLowest }]}>
        <View style={styles.labelRow}>
          <Text style={{ color: palette.onSurface, fontSize: 12, fontWeight: "800" }}>
            NỘI DUNG PHÂN TÍCH
          </Text>
          <TouchableOpacity onPress={() => setRawText(SAMPLE_CODE)}>
            <Text style={{ color: palette.primary, fontSize: 12, fontWeight: "700" }}>
              + Chèn code mẫu
            </Text>
          </TouchableOpacity>
        </View>

        <TextInput
          multiline
          value={rawText}
          onChangeText={setRawText}
          placeholder="Ví dụ: SOLID là gì... hoặc dán Laravel Controller..."
          placeholderTextColor={palette.outline}
          style={[
            styles.input,
            { backgroundColor: palette.surfaceLow, color: palette.onSurface },
          ]}
        />

        {!!message && (
          <Text style={{ color: palette.primary, fontSize: 13, fontWeight: "600" }}>
            {message}
          </Text>
        )}

        <TouchableOpacity disabled={loading} onPress={() => void handleAnalyze()}>
          <LinearGradient
            colors={[palette.primary, palette.primaryContainer]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.cta}
          >
            <Text style={styles.ctaText}>
              {loading ? "Đang phân tích..." : "Phân tích & Tạo câu hỏi"}
            </Text>
            <Ionicons name="sparkles" size={18} color="#fff" />
          </LinearGradient>
        </TouchableOpacity>
      </View>

      {cards.length > 0 && (
        <View style={{ gap: 12 }}>
          <View style={styles.previewHeader}>
            <Text style={{ color: palette.onSurface, fontSize: 18, fontWeight: "800" }}>
              Bản xem trước ({cards.length})
            </Text>
            <TouchableOpacity
              onPress={() => void handleSaveAll()}
              style={[styles.saveAllBtn, { backgroundColor: palette.secondary }]}
            >
              <Text style={{ color: "#fff", fontSize: 12, fontWeight: "700" }}>Lưu tất cả</Text>
            </TouchableOpacity>
          </View>

          {cards.map((card, idx) => {
            const saved = savedIndexes.has(idx);
            return (
              <View key={idx} style={[styles.previewCard, { backgroundColor: palette.surfaceLow }]}>
                <Text style={{ color: palette.primary, fontSize: 11, fontWeight: "800", textTransform: "uppercase" }}>
                  {card.category}
                </Text>
                <Text style={{ color: palette.onSurface, fontSize: 16, fontWeight: "700" }}>
                  {card.question}
                </Text>
                <View style={[styles.hintBox, { backgroundColor: palette.surfaceLowest }]}>
                  <Text style={{ color: palette.onSurfaceVariant, fontSize: 12, fontStyle: "italic" }}>
                    Gợi ý: {card.hint}
                  </Text>
                </View>
                <TouchableOpacity
                  disabled={saved}
                  onPress={() => void handleSaveOne(card, idx)}
                  style={[
                    styles.saveBtn,
                    { backgroundColor: saved ? palette.successBg : palette.surfaceLowest },
                  ]}
                >
                  <Ionicons
                    name={saved ? "checkmark-circle" : "bookmark-outline"}
                    size={16}
                    color={saved ? palette.successText : palette.primary}
                  />
                  <Text
                    style={{
                      color: saved ? palette.successText : palette.primary,
                      fontWeight: "700",
                      fontSize: 13,
                    }}
                  >
                    {saved ? "Đã lưu vào kho" : "Lưu vào kho"}
                  </Text>
                </TouchableOpacity>
              </View>
            );
          })}
        </View>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { padding: 18, paddingBottom: 110, gap: 14 },
  heroTitle: { fontSize: 30, fontWeight: "800", lineHeight: 36 },
  card: {
    borderRadius: RADII.lg,
    padding: 18,
    gap: 12,
    shadowColor: "#4d2126",
    shadowOpacity: 0.06,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3,
  },
  labelRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  input: {
    minHeight: 140,
    borderRadius: 16,
    padding: 14,
    fontFamily: "monospace",
    fontSize: 13,
    textAlignVertical: "top",
  },
  cta: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 15,
    borderRadius: RADII.full,
  },
  ctaText: { color: "#fff", fontWeight: "800", fontSize: 15 },
  previewHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  saveAllBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: RADII.full },
  previewCard: { borderRadius: RADII.md, padding: 16, gap: 10 },
  hintBox: { padding: 10, borderRadius: 10 },
  saveBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 11,
    borderRadius: RADII.full,
  },
});
