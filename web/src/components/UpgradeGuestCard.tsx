import React, { useEffect, useState } from "react";
import { api } from "../api/client";
import type { UserProfile } from "../types";

interface UpgradeGuestCardProps {
  onUpgraded: (token: string, user: UserProfile) => void;
  openSignal?: number;
}

/** Shown to guests: turns the guest into a real account in place, so no progress is lost. */
export const UpgradeGuestCard: React.FC<UpgradeGuestCardProps> = ({
  onUpgraded,
  openSignal = 0,
}) => {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (openSignal > 0) {
      setOpen(true);
    }
  }, [openSignal]);
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const res = await api.upgradeGuest({ email, username, password });
      onUpgraded(res.access_token, res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể tạo tài khoản");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="bg-secondary-container/60 dark:bg-slate-800 rounded-2xl p-5 space-y-3">
      <div className="flex items-start gap-3">
        <span className="material-symbols-outlined text-primary material-symbols-filled">cloud_upload</span>
        <div className="space-y-1">
          <h3 className="font-headline font-extrabold text-on-surface dark:text-white">Lưu tiến độ học</h3>
          <p className="text-xs text-on-surface-variant dark:text-slate-300 leading-relaxed">
            Bạn đang dùng tài khoản khách. Tài khoản khách bị xoá sau 7 ngày nếu chưa học, hoặc sau 90 ngày
            không hoạt động. Tạo tài khoản để giữ toàn bộ thẻ, XP và chuỗi ngày học, và đăng nhập trên máy khác.
          </p>
        </div>
      </div>

      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="w-full py-3 rounded-full hero-gradient text-white font-bold text-sm shadow-lg"
        >
          Tạo tài khoản, giữ tiến độ
        </button>
      ) : (
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-2.5">
          <input
            type="text"
            required
            minLength={2}
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Tên của bạn"
            className="w-full bg-surface-lowest dark:bg-slate-900 rounded-xl px-4 py-3 text-sm"
          />
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email"
            className="w-full bg-surface-lowest dark:bg-slate-900 rounded-xl px-4 py-3 text-sm"
          />
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Mật khẩu (tối thiểu 6 ký tự)"
            className="w-full bg-surface-lowest dark:bg-slate-900 rounded-xl px-4 py-3 text-sm"
          />
          {error && <p className="text-xs font-bold text-primary">{error}</p>}
          <button
            type="submit"
            disabled={saving}
            className="w-full py-3 rounded-full hero-gradient text-white font-bold text-sm shadow-lg disabled:opacity-60"
          >
            {saving ? "Đang lưu..." : "Lưu tài khoản"}
          </button>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="w-full text-xs text-outline py-1"
          >
            Để sau
          </button>
        </form>
      )}
    </section>
  );
};
