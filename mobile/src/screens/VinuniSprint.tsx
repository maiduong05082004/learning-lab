import React, { useEffect, useState } from "react";
import { Text, TouchableOpacity, View } from "react-native";
import type { CraftPalette } from "../theme/tokens";

export const SPRINT_CATEGORY = "AI Thực chiến";
export const SPRINT_DAYS = [
  { day: "22/12", name: "AI và chỉ số", goal: "Phân biệt TP/FP/FN, Precision, Recall; sau đó học F1." },
  { day: "23/12", name: "Python và dữ liệu", goal: "Đọc if/for/list/dict; tự lọc và nhóm dữ liệu trước khi xem đáp án." },
  { day: "24/12", name: "Xác suất, logic, tình huống", goal: "Luyện suy luận và trả lời theo khung kiểm tra → xử lý → đo lại." },
  { day: "25/12", name: "Luyện đề tổng hợp", goal: "Bấm giờ 45 phút, làm trước khi xem lời giải; ôn lại các câu sai." },
] as const;
export type SprintDay = (typeof SPRINT_DAYS)[number]["day"];

export function VinuniSprint({ palette, day, onSelect }: { palette: CraftPalette; day: SprintDay; onSelect: (day: SprintDay) => void }) {
  return (
    <View accessibilityLabel="Lộ trình VinUni" style={{ backgroundColor: palette.surfaceLow, padding: 16, borderRadius: 20, gap: 10 }}>
      <Text style={{ color: palette.onSurface, fontWeight: "800", fontSize: 17 }}>Ôn cấp tốc tới 26/12/2026</Text>
      <Text style={{ color: palette.onSurfaceVariant, fontSize: 13 }}>10 câu/buổi · 60–90 phút · mục tiêu luyện 8/10, không phải điểm chuẩn chính thức.</Text>
      <View style={{ gap: 8 }}>
        {SPRINT_DAYS.map((item) => (
          <TouchableOpacity key={item.day} accessibilityRole="button" accessibilityState={{ selected: day === item.day }}
            onPress={() => onSelect(item.day)} style={{ backgroundColor: day === item.day ? palette.primary : palette.surfaceContainer, padding: 12, borderRadius: 12 }}>
            <Text style={{ color: day === item.day ? "#fff" : palette.onSurface, fontWeight: "700" }}>{item.day} · {item.name}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <Text style={{ color: palette.onSurface, fontSize: 13 }}>{SPRINT_DAYS.find((item) => item.day === day)?.goal}</Text>
      {day === "25/12" && <PracticeTimer palette={palette} />}
      <Text style={{ color: palette.onSurfaceVariant, fontSize: 12 }}>Nếu có 30 phút: 10 phút đọc, 15 phút tự làm, 5 phút chữa. Câu tự soạn, không phải đề thi thật. Ngày 26 chỉ ôn lỗi, kiểm tra ca thi và giấy tờ.</Text>
    </View>
  );
}


function PracticeTimer({ palette }: { palette: CraftPalette }) {
  const [deadline, setDeadline] = useState<number | null>(null);
  const [seconds, setSeconds] = useState(45 * 60);
  useEffect(() => {
    if (deadline === null) return;
    const tick = () => {
      const left = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setSeconds(left);
      if (!left) setDeadline(null);
    };
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [deadline]);
  const time = [Math.floor(seconds / 60), seconds % 60].map((n) => String(n).padStart(2, "0")).join(":");
  return (
    <View style={{ backgroundColor: palette.surfaceContainer, padding: 12, borderRadius: 12, gap: 8 }}>
      <Text style={{ color: palette.onSurface, fontSize: 22, fontWeight: "800" }}>{time}</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 16 }}>
        {deadline === null && seconds > 0 && (
          <TouchableOpacity accessibilityRole="button" onPress={() => setDeadline(Date.now() + 45 * 60 * 1000)}>
            <Text style={{ color: palette.primary, fontWeight: "800" }}>Bắt đầu 45 phút</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity accessibilityRole="button" onPress={() => { setDeadline(null); setSeconds(45 * 60); }}>
          <Text style={{ color: palette.primary, fontWeight: "800" }}>Đặt lại</Text>
        </TouchableOpacity>
      </View>
      <Text style={{ color: palette.onSurfaceVariant, fontSize: 12 }}>{seconds === 0 ? "Hết giờ: chuyển sang chữa lỗi." : "Luyện có phản hồi từng câu; không phải bài thi chính thức."}</Text>
    </View>
  );
}
