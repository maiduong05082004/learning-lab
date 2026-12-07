import React, { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../api/client";
import type { ContentPack } from "../types";
import { BackHeader } from "./VaultAndHistoryViews";

const PACK_ICONS: Record<string, string> = {
  "php-basics": "code",
  oop: "category",
  solid: "architecture",
  laravel: "deployed_code",
  sql: "database",
  "design-patterns": "schema",
};

interface Notice {
  packId: string;
  text: string;
}

export const LibraryPage: React.FC<{
  onBack: () => void;
  onVaultChanged: () => void;
  onGoLearn: () => void;
}> = ({ onBack, onVaultChanged, onGoLearn }) => {
  const [packs, setPacks] = useState<ContentPack[] | null>(null);
  const [loadError, setLoadError] = useState("");
  const [installing, setInstalling] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [installError, setInstallError] = useState<Notice | null>(null);
  const busyRef = useRef(false);

  const load = useCallback(async () => {
    setLoadError("");
    try {
      const res = await api.listPacks();
      setPacks(res.items);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Không tải được thư viện");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const install = async (pack: ContentPack) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setInstalling(pack.id);
    setNotice(null);
    setInstallError(null);
    try {
      const res = await api.installPack(pack.id);
      setPacks((prev) => prev?.map((p) => (p.id === res.pack.id ? res.pack : p)) ?? prev);
      const badges = res.unlocked_badges.map((b) => b.name).join(", ");
      setNotice({
        packId: pack.id,
        text: `Đã thêm ${res.added} câu vào Vault.${badges ? ` Mở khoá huy hiệu: ${badges}.` : ""}`,
      });
      onVaultChanged();
    } catch (err) {
      setInstallError({ packId: pack.id, text: err instanceof Error ? err.message : "Thêm gói thất bại" });
    } finally {
      busyRef.current = false;
      setInstalling(null);
    }
  };

  return (
    <div className="space-y-6">
      <BackHeader
        title="Thư viện câu hỏi"
        subtitle="Thêm gói câu hỏi có sẵn vào Vault để học ngay"
        onBack={onBack}
      />

      {loadError && (
        <div className="bg-surface-container dark:bg-red-950/40 text-primary dark:text-red-300 rounded-2xl p-5 flex items-center justify-between gap-4">
          <span className="text-sm font-semibold">{loadError}</span>
          <button type="button" onClick={() => void load()} className="font-bold text-sm underline shrink-0">
            Thử lại
          </button>
        </div>
      )}

      {!packs && !loadError && (
        <div className="bg-surface-low dark:bg-slate-800 rounded-3xl p-8 text-center text-sm">Đang tải thư viện...</div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {packs?.map((pack) => {
          const missing = pack.question_count - pack.installed_count;
          const complete = missing <= 0;
          const percent = Math.round((pack.installed_count / pack.question_count) * 100);
          const busy = installing === pack.id;
          return (
            <article
              key={pack.id}
              className="bg-surface-low dark:bg-slate-800 rounded-3xl p-5 flex flex-col gap-4"
              data-pack={pack.id}
            >
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-2xl bg-white dark:bg-slate-900 flex items-center justify-center shadow-sm shrink-0">
                  <span className="material-symbols-outlined text-primary">{PACK_ICONS[pack.id] ?? "library_books"}</span>
                </div>
                <div className="min-w-0">
                  <h3 className="font-headline font-extrabold text-lg leading-tight">{pack.title}</h3>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-primary mt-0.5">{pack.category}</p>
                  <p className="text-sm text-on-surface-variant dark:text-slate-400 mt-2">{pack.description}</p>
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs font-bold text-on-surface-variant dark:text-slate-400 mb-1.5">
                  <span>Đã có trong Vault</span>
                  <span>
                    {pack.installed_count}/{pack.question_count} câu
                  </span>
                </div>
                <div className="h-2 rounded-full bg-surface-container dark:bg-slate-700 overflow-hidden">
                  <div className="h-full hero-gradient rounded-full" style={{ width: `${percent}%` }} />
                </div>
              </div>

              {notice?.packId === pack.id && (
                <div className="flex items-center justify-between gap-3 rounded-2xl bg-secondary-container/60 text-on-secondary-container px-4 py-3 text-sm font-semibold">
                  <span>{notice.text}</span>
                  <button type="button" onClick={onGoLearn} className="font-extrabold underline shrink-0">
                    Học ngay
                  </button>
                </div>
              )}
              {installError?.packId === pack.id && (
                <p className="text-sm font-semibold text-primary dark:text-red-300">{installError.text}</p>
              )}

              <button
                type="button"
                onClick={() => void install(pack)}
                disabled={complete || installing !== null}
                className={`mt-auto w-full py-3 rounded-full text-sm font-extrabold transition-all ${
                  complete
                    ? "bg-surface-container dark:bg-slate-700 text-on-surface-variant dark:text-slate-300"
                    : "hero-gradient text-white shadow-md shadow-primary/20 active:scale-[0.98]"
                } disabled:cursor-not-allowed ${!complete && installing !== null ? "opacity-60" : ""}`}
              >
                {busy
                  ? "Đang thêm..."
                  : complete
                    ? "Đã có đủ trong Vault"
                    : pack.installed_count > 0
                      ? `Thêm ${missing} câu còn thiếu`
                      : `Thêm ${pack.question_count} câu vào Vault`}
              </button>
            </article>
          );
        })}
      </div>
    </div>
  );
};
