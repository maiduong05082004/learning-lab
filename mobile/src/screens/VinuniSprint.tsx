import React, { useEffect, useState } from "react";
import { Text, TouchableOpacity, View } from "react-native";
import type { CraftPalette } from "../theme/tokens";

export const SPRINT_CATEGORY = "AI Thực chiến";
export const SPRINT_DAYS = [
  { day: "22/12", name: "AI & Python cơ bản", count: 50, goal: "5 phiên × 10 câu. Feature/label, phân loại/hồi quy, Precision=TP/(TP+FP), Recall=TP/(TP+FN), F1=2PR/(P+R). Python: list, dict, range." },
  { day: "23/12", name: "Python, dữ liệu & toán", count: 50, goal: "5 phiên × 10 câu. Hàm, vòng lặp, lọc dữ liệu; mean=tổng/n, median=giữa sau sắp xếp; P(A∪B)=P(A)+P(B)−P(A∩B). Không hoàn lại: cập nhật mẫu số." },
  { day: "24/12", name: "Logic & tình huống", count: 60, goal: "6 phiên × 10 câu. P⇒Q chỉ sai khi P đúng Q sai; De Morgan, suy luận, rò rỉ dữ liệu, công bằng. Kiểm tra → xử lý → đo lại." },
  { day: "25/12", name: "Đề thử tổng hợp", count: 40, goal: "40 câu, 90 phút tự đặt. Chỉ xem đúng/sai ở cuối phiên; mục tiêu 32/40. Sau đó ôn lỗi." },
] as const;
export type SprintDay = (typeof SPRINT_DAYS)[number]["day"];

export function VinuniSprint({ palette, day, onSelect }: { palette: CraftPalette; day: SprintDay; onSelect: (day: SprintDay) => void }) {
  return (
    <View accessibilityLabel="Lộ trình VinUni" style={{ backgroundColor: palette.surfaceLow, padding: 16, borderRadius: 20, gap: 10 }}>
      <Text style={{ color: palette.onSurface, fontWeight: "800", fontSize: 17 }}>Ôn cấp tốc tới 26/12/2026</Text>
      <Text style={{ color: palette.onSurfaceVariant, fontSize: 13 }}>200 câu · 10 câu/phiên học · 2,5–3 giờ/ngày · mục tiêu ≥80%, không phải điểm chuẩn.</Text>
      <View style={{ gap: 8 }}>
        {SPRINT_DAYS.map((item) => (
          <TouchableOpacity key={item.day} accessibilityRole="button" accessibilityState={{ selected: day === item.day }}
            onPress={() => onSelect(item.day)} style={{ backgroundColor: day === item.day ? palette.primary : palette.surfaceContainer, padding: 12, borderRadius: 12 }}>
            <Text style={{ color: day === item.day ? "#fff" : palette.onSurface, fontWeight: "700" }}>{item.day} · {item.name} · {item.count} câu</Text>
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
  const [seconds, setSeconds] = useState(90 * 60);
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
          <TouchableOpacity accessibilityRole="button" onPress={() => setDeadline(Date.now() + 90 * 60 * 1000)}>
            <Text style={{ color: palette.primary, fontWeight: "800" }}>Bắt đầu 90 phút</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity accessibilityRole="button" onPress={() => { setDeadline(null); setSeconds(90 * 60); }}>
          <Text style={{ color: palette.primary, fontWeight: "800" }}>Đặt lại</Text>
        </TouchableOpacity>
      </View>
      <Text style={{ color: palette.onSurfaceVariant, fontSize: 12 }}>{seconds === 0 ? "Hết giờ: chuyển sang chữa lỗi." : "Đồng hồ tự luyện, không tự nộp bài."}</Text>
    </View>
  );
}
