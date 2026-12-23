import React, { useEffect, useRef, useState } from "react";
import { api } from "../api/client";
import type { ContentPack, UserProfile } from "../types";

// Same choices as mobile/src/onboarding/onboardingPlan.ts (the web has no reminder step: no notifications).
const GOAL_CHOICES = [
  { value: 5, label: "Nhẹ nhàng", hint: "5 câu/ngày, khoảng 3 phút" },
  { value: 10, label: "Đều đặn", hint: "10 câu/ngày, khoảng 7 phút" },
  { value: 20, label: "Tăng tốc", hint: "20 câu/ngày, khoảng 15 phút" },
];

const PACK_ICONS: Record<string, string> = {
  "php-basics": "code",
  oop: "category",
  solid: "architecture",
  laravel: "deployed_code",
  sql: "database",
  "design-patterns": "schema",
};

type Step = "topics" | "goal";

export const OnboardingPage: React.FC<{
  user: UserProfile;
  onDone: (user: UserProfile) => void;
  /** For a guest who already has an account: drops this new guest and opens the sign-in form. */
  onSignIn?: () => Promise<void>;
}> = ({ user, onDone, onSignIn }) => {
  const [step, setStep] = useState<Step>("topics");
  const [packs, setPacks] = useState<ContentPack[] | null>(null);
  const [packsFailed, setPacksFailed] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [goal, setGoal] = useState(GOAL_CHOICES.some((g) => g.value === user.daily_goal) ? user.daily_goal : 10);
  const [busy, setBusy] = useState<"install" | "finish" | "signin" | null>(null);
  const [error, setError] = useState("");
  const busyRef = useRef(false);

  useEffect(() => {
    api
      .listPacks()
      .then((res) => setPacks(res.items))
      .catch(() => {
        setPacks([]);
        setPacksFailed(true);
      });
  }, []);

  const exclusive = async (kind: "install" | "finish" | "signin", action: () => Promise<void>) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(kind);
    setError("");
    try {
      await action();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Có lỗi xảy ra, vui lòng thử lại");
    } finally {
      busyRef.current = false;
      setBusy(null);
    }
  };

  const toggle = (id: string) =>
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const installAndContinue = () =>
    exclusive("install", async () => {
      for (const id of selected) {
        await api.installPack(id);
      }
      setStep("goal");
    });

  const finish = (skipped: boolean) =>
    exclusive("finish", async () => {
      const topics: string[] = [];
      for (const pack of packs ?? []) {
        if (selected.includes(pack.id) && !topics.includes(pack.category)) topics.push(pack.category);
      }
      const body = skipped
        ? { onboarded: true as const }
        : { onboarded: true as const, daily_goal: goal, ...(topics.length ? { preferred_topics: topics } : {}) };
      onDone(await api.updateProfile(body));
    });

  const stepIndex = step === "topics" ? 0 : 1;

  return (
    <div className="min-h-screen bg-surface dark:bg-slate-900 text-on-surface dark:text-slate-100 flex justify-center p-5 md:p-10">
      <div className="w-full max-w-3xl space-y-8">
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-2" aria-label={`Bước ${stepIndex + 1}/2`}>
            {[0, 1].map((i) => (
              <span
                key={i}
                className={`h-2 rounded-full transition-all ${i === stepIndex ? "w-8 hero-gradient" : "w-2 bg-surface-high dark:bg-slate-700"}`}
              />
            ))}
            <span className="ml-2 text-xs font-bold text-on-surface-variant dark:text-slate-400">Bước {stepIndex + 1}/2</span>
          </div>
          <button
            type="button"
            onClick={() => void finish(true)}
            disabled={busy !== null}
            className="text-sm font-bold text-on-surface-variant dark:text-slate-400 hover:text-primary disabled:opacity-50"
          >
            Bỏ qua
          </button>
        </header>

        {step === "topics" ? (
          <section className="space-y-6">
            <div>
              <h1 className="font-headline font-extrabold text-3xl md:text-4xl tracking-tight">
                Chào {user.username}! Bạn muốn học gì?
              </h1>
              <p className="text-sm text-on-surface-variant dark:text-slate-400 mt-2">
                Chọn một hoặc nhiều chủ đề. Các gói có số câu riêng và sẽ được thêm vào Vault để học ngay. Bạn có thể
                thêm gói khác sau trong Profile → Thư viện câu hỏi.
              </p>
              {user.is_guest && onSignIn && (
                <p className="text-sm text-on-surface-variant dark:text-slate-400 mt-3">
                  Đã có tài khoản?{" "}
                  <button
                    type="button"
                    onClick={() => void exclusive("signin", onSignIn)}
                    disabled={busy !== null}
                    className="font-bold text-primary hover:underline disabled:opacity-50"
                  >
                    {busy === "signin" ? "Đang mở đăng nhập..." : "Đăng nhập"}
                  </button>
                </p>
              )}
            </div>
            {!packs && <p className="text-sm">Đang tải chủ đề...</p>}
            {packsFailed && (
              <p className="text-sm font-bold text-primary">
                Chưa tải được danh sách chủ đề. Bạn vẫn học được với các câu có sẵn, và thêm chủ đề sau trong Profile →
                Thư viện câu hỏi.
              </p>
            )}
            <div className="grid gap-3 sm:grid-cols-2">
              {packs?.slice().sort((a, b) => Number(b.id === "vinuni-ai-sprint") - Number(a.id === "vinuni-ai-sprint")).map((pack) => {
                const on = selected.includes(pack.id);
                return (
                  <button
                    key={pack.id}
                    type="button"
                    role="checkbox"
                    aria-checked={on}
                    data-pack={pack.id}
                    disabled={busy !== null}
                    onClick={() => toggle(pack.id)}
                    className={`text-left rounded-3xl p-5 flex gap-4 items-start transition-all border-2 disabled:opacity-60 disabled:cursor-not-allowed ${
                      on
                        ? "border-primary bg-surface-lowest dark:bg-slate-800 shadow-md shadow-primary/10"
                        : "border-transparent bg-surface-low dark:bg-slate-800/60"
                    }`}
                  >
                    <span className="material-symbols-outlined text-primary mt-0.5">{PACK_ICONS[pack.id] ?? "library_books"}</span>
                    <span className="flex-1 min-w-0">
                      <span className="block font-headline font-extrabold">{pack.title} · {pack.question_count} câu</span>
                      <span className="block text-xs text-on-surface-variant dark:text-slate-400 mt-1">{pack.description}</span>
                    </span>
                    <span className={`material-symbols-outlined ${on ? "text-primary material-symbols-filled" : "text-outline-variant"}`}>
                      {on ? "check_circle" : "radio_button_unchecked"}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        ) : (
          <section className="space-y-6">
            <div>
              <h1 className="font-headline font-extrabold text-3xl md:text-4xl tracking-tight">Mỗi ngày bạn muốn ôn bao nhiêu câu?</h1>
              <p className="text-sm text-on-surface-variant dark:text-slate-400 mt-2">
                Học đều mỗi ngày giúp giữ chuỗi ngày học. Bạn đổi được mục tiêu này trong Cài đặt.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              {GOAL_CHOICES.map((g) => (
                <button
                  key={g.value}
                  type="button"
                  role="radio"
                  aria-checked={goal === g.value}
                  onClick={() => setGoal(g.value)}
                  className={`text-left rounded-3xl p-5 border-2 transition-all ${
                    goal === g.value
                      ? "border-primary bg-surface-lowest dark:bg-slate-800 shadow-md shadow-primary/10"
                      : "border-transparent bg-surface-low dark:bg-slate-800/60"
                  }`}
                >
                  <span className="block font-headline font-extrabold text-2xl text-primary">{g.value}</span>
                  <span className="block font-bold mt-1">{g.label}</span>
                  <span className="block text-xs text-on-surface-variant dark:text-slate-400 mt-1">{g.hint}</span>
                </button>
              ))}
            </div>
          </section>
        )}

        {error && <p className="text-sm font-semibold text-primary dark:text-red-300">{error}</p>}

        <footer className="flex flex-wrap items-center justify-end gap-3">
          {step === "goal" && (
            <button
              type="button"
              onClick={() => setStep("topics")}
              disabled={busy !== null}
              className="px-6 py-3 rounded-full text-sm font-bold bg-surface-low dark:bg-slate-800 disabled:opacity-60"
            >
              Quay lại
            </button>
          )}
          <button
            type="button"
            onClick={() => void (step === "topics" ? installAndContinue() : finish(false))}
            disabled={busy !== null}
            className="px-8 py-3 rounded-full text-sm font-extrabold hero-gradient text-white shadow-md shadow-primary/20 disabled:opacity-60"
          >
            {busy === "install"
              ? "Đang thêm câu hỏi..."
              : busy === "finish"
                ? "Đang lưu..."
                : step === "topics"
                  ? selected.length > 0
                    ? `Thêm ${selected.length} chủ đề và tiếp tục`
                    : "Tiếp tục, chưa chọn chủ đề"
                  : "Bắt đầu học"}
          </button>
        </footer>
      </div>
    </div>
  );
};
