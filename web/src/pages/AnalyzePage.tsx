import React, { useState } from "react";
import { api } from "../api/client";
import type { AnalyzedCardDraft } from "../types";

interface AnalyzePageProps {
  onVaultUpdated: () => void;
}

const SAMPLE_SNIPPET = `class OrderController extends Controller
{
    public function __construct(private PaymentGateway $gateway) {}

    // SOLID Single Responsibility & Laravel Dependency Injection
    public function store(StoreOrderRequest $request)
    {
        $orders = Order::with(['customer', 'items'])->latest()->paginate(15);
        return response()->json($orders);
    }
}`;

export const AnalyzePage: React.FC<AnalyzePageProps> = ({ onVaultUpdated }) => {
  const [rawText, setRawText] = useState<string>("");
  const [cards, setCards] = useState<AnalyzedCardDraft[]>([]);
  const [savedIndexes, setSavedIndexes] = useState<Set<number>>(new Set());
  const [meta, setMeta] = useState<{
    accuracy: number;
    totalGenerated: number;
    sourcesCount: number;
    provider: string;
  }>({
    accuracy: 98.4,
    totalGenerated: 1240,
    sourcesCount: 45,
    provider: "builtin-craft-analyzer",
  });
  const [loading, setLoading] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string>("");
  const [error, setError] = useState<string>("");

  const handleAnalyze = async () => {
    if (rawText.trim().length < 10) {
      setError("Vui lòng nhập ít nhất 10 ký tự kiến thức hoặc code để AI phân tích.");
      return;
    }
    setError("");
    setStatusMessage("");
    setLoading(true);
    try {
      const res = await api.analyzeContent({ raw_text: rawText, max_questions: 6 });
      setCards(res.cards);
      setSavedIndexes(new Set());
      setMeta({
        accuracy: res.accuracy_score,
        totalGenerated: res.total_generated_all_time,
        sourcesCount: res.total_sources_analyzed,
        provider: res.provider_used,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể phân tích nội dung.");
    } finally {
      setLoading(false);
    }
  };

  const handleSaveOne = async (card: AnalyzedCardDraft, idx: number) => {
    if (savedIndexes.has(idx)) return;
    await api.bulkSaveCards([card]);
    setSavedIndexes((prev) => new Set(prev).add(idx));
    setStatusMessage(`Đã lưu câu hỏi "${card.topic_tag}" vào My Knowledge Vault.`);
    onVaultUpdated();
  };

  const handleSaveAll = async () => {
    const unsaved = cards.filter((_, idx) => !savedIndexes.has(idx));
    if (!unsaved.length) return;
    await api.bulkSaveCards(unsaved);
    setSavedIndexes(new Set(cards.map((_, idx) => idx)));
    setStatusMessage(`Đã lưu toàn bộ ${unsaved.length} câu hỏi vào My Knowledge Vault!`);
    onVaultUpdated();
  };

  return (
    <div className="space-y-10">
      {/* Hero Section & Input Canvas (from Image 4.html) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 space-y-5">
          <h2 className="font-headline font-extrabold text-4xl lg:text-5xl text-on-surface dark:text-white leading-tight tracking-tight">
            Tạo câu hỏi từ <span className="text-primary">dữ liệu</span> của bạn
          </h2>
          <p className="text-base md:text-lg text-on-surface-variant dark:text-slate-300 font-medium leading-relaxed">
            Dán nội dung về PHP, Laravel hoặc SOLID vào đây để AI tự động tạo câu hỏi ôn tập. Biến kiến thức thô thành lộ trình ghi nhớ thông minh.
          </p>
          <div className="p-5 rounded-2xl bg-surface-low dark:bg-slate-800 flex gap-3 items-start">
            <span className="material-symbols-outlined text-primary">lightbulb</span>
            <div className="space-y-2">
              <p className="text-sm font-medium text-on-surface-variant dark:text-slate-300">
                Thử dán một đoạn code Laravel Controller để xem AI phân tích logic nghiệp vụ của bạn.
              </p>
              <button
                type="button"
                onClick={() => setRawText(SAMPLE_SNIPPET)}
                className="text-xs font-bold text-primary hover:underline"
              >
                + Chèn đoạn code Laravel mẫu
              </button>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          <div className="bg-surface-lowest dark:bg-slate-800 rounded-[2rem] p-6 craft-shadow">
            <label
              htmlFor="data-input"
              className="block text-xs font-extrabold text-on-surface dark:text-slate-200 mb-3 uppercase tracking-widest"
            >
              Nội dung phân tích
            </label>
            <textarea
              id="data-input"
              rows={8}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder="Ví dụ: SOLID là gì... hoặc Các tính chất của PHP, Laravel Service Container, Eloquent with()..."
              className="w-full bg-surface-low dark:bg-slate-900 rounded-2xl p-5 font-mono text-sm border-none focus:outline-none focus:ring-2 focus:ring-primary-container text-on-surface dark:text-slate-100 resize-y"
            />
            {error && <p className="text-sm font-semibold text-primary mt-3">{error}</p>}
            {statusMessage && (
              <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-400 mt-3">
                {statusMessage}
              </p>
            )}
            <div className="mt-5 flex justify-end gap-3 flex-wrap">
              <button
                type="button"
                disabled={loading}
                onClick={() => void handleAnalyze()}
                className="hero-gradient text-white px-7 py-3.5 rounded-full font-bold text-base flex items-center gap-2.5 shadow-lg hover:scale-[1.02] active:scale-95 transition-transform disabled:opacity-60"
              >
                <span>{loading ? "Đang phân tích..." : "Phân tích & Tạo câu hỏi"}</span>
                <span className="material-symbols-outlined">auto_awesome</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Preview Section */}
      {cards.length > 0 && (
        <section className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-primary-container flex items-center justify-center">
                <span className="material-symbols-outlined text-on-primary-container">
                  visibility
                </span>
              </div>
              <h3 className="font-headline font-bold text-2xl text-on-surface dark:text-white">
                Bản xem trước câu hỏi
              </h3>
            </div>
            <div className="flex items-center gap-3">
              <span className="px-4 py-1.5 rounded-full bg-surface-container text-on-surface-variant text-xs font-bold uppercase tracking-wider">
                {cards.length} câu hỏi mới
              </span>
              <button
                type="button"
                onClick={() => void handleSaveAll()}
                className="px-5 py-2 rounded-full bg-secondary text-white text-xs font-bold shadow-md hover:opacity-95"
              >
                Lưu tất cả vào kho
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {cards.map((card, idx) => {
              const isSaved = savedIndexes.has(idx);
              return (
                <div
                  key={idx}
                  className="bg-surface-low dark:bg-slate-800 rounded-3xl p-7 flex flex-col justify-between gap-5 hover:bg-surface-container dark:hover:bg-slate-700/80 transition-colors"
                >
                  <div className="space-y-3">
                    <span className="text-xs font-bold text-primary uppercase tracking-widest">
                      {card.category}
                    </span>
                    <h4 className="font-headline font-bold text-lg leading-snug text-on-surface dark:text-white">
                      {card.question}
                    </h4>
                    <div className="p-3.5 rounded-xl bg-surface-lowest dark:bg-slate-900">
                      <p className="text-xs text-on-surface-variant dark:text-slate-300 italic">
                        Gợi ý: {card.hint}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={isSaved}
                    onClick={() => void handleSaveOne(card, idx)}
                    className={`w-full py-3 rounded-full font-bold text-sm flex items-center justify-center gap-2 transition-colors ${
                      isSaved
                        ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200"
                        : "bg-white dark:bg-slate-900 text-primary hover:bg-primary hover:text-white"
                    }`}
                  >
                    <span className="material-symbols-outlined text-sm">
                      {isSaved ? "check_circle" : "bookmark"}
                    </span>
                    {isSaved ? "Đã lưu vào kho" : "Lưu vào kho"}
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Stats Backdrop Decoration */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-primary/5 dark:bg-slate-800 rounded-3xl p-7 flex items-center gap-5">
          <div className="w-14 h-14 rounded-2xl hero-gradient flex items-center justify-center text-white shadow-lg shadow-primary/20 shrink-0">
            <span className="material-symbols-outlined text-2xl">query_stats</span>
          </div>
          <div>
            <h4 className="font-headline font-bold text-lg">Độ chính xác AI ({meta.provider})</h4>
            <p className="text-sm text-on-surface-variant dark:text-slate-300">
              Phân tích đạt độ chính xác {meta.accuracy}% cho các tài liệu kỹ thuật PHP/Laravel.
            </p>
          </div>
        </div>
        <div className="bg-secondary/5 dark:bg-slate-800 rounded-3xl p-7 flex items-center gap-5">
          <div className="w-14 h-14 rounded-2xl bg-secondary flex items-center justify-center text-white shadow-lg shadow-secondary/20 shrink-0">
            <span className="material-symbols-outlined text-2xl">history_edu</span>
          </div>
          <div>
            <h4 className="font-headline font-bold text-lg">Lịch sử phân tích</h4>
            <p className="text-sm text-on-surface-variant dark:text-slate-300">
              Đã tạo {meta.totalGenerated} câu hỏi từ {meta.sourcesCount} lần phân tích dữ liệu.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
