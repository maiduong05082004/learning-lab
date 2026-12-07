import React, { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../api/client";
import type { QuestionItem, StudySessionRecord, UserProfile } from "../types";

interface BackHeaderProps {
  title: string;
  subtitle: string;
  onBack: () => void;
}

export const BackHeader: React.FC<BackHeaderProps> = ({ title, subtitle, onBack }) => (
  <div className="flex items-center gap-3">
    <button
      type="button"
      onClick={onBack}
      className="w-10 h-10 rounded-full bg-surface-low dark:bg-slate-800 flex items-center justify-center hover:bg-surface-container"
    >
      <span className="material-symbols-outlined">arrow_back</span>
    </button>
    <div>
      <h2 className="font-headline font-extrabold text-2xl">{title}</h2>
      <p className="text-xs text-on-surface-variant dark:text-slate-400">{subtitle}</p>
    </div>
  </div>
);

export const VaultView: React.FC<{
  onBack: () => void;
  onVaultChanged: () => void;
}> = ({ onBack, onVaultChanged }) => {
  const [items, setItems] = useState<QuestionItem[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [selectedCat, setSelectedCat] = useState<string>("All");
  const [search, setSearch] = useState<string>("");
  const [showCreate, setShowCreate] = useState<boolean>(false);
  const [form, setForm] = useState({
    category: "Laravel Advanced",
    topic_tag: "Laravel",
    question: "",
    hint: "",
    answer: "",
    code_snippet: "",
  });

  const load = useCallback(async () => {
    const res = await api.listQuestions({ category: selectedCat, search });
    setItems(res.items);
    setCategories(res.categories);
  }, [selectedCat, search]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.question.trim() || !form.answer.trim()) return;
    await api.createQuestion(form);
    setForm({
      category: "Laravel Advanced",
      topic_tag: "Laravel",
      question: "",
      hint: "",
      answer: "",
      code_snippet: "",
    });
    setShowCreate(false);
    await load();
    onVaultChanged();
  };

  const handleDelete = async (id: number) => {
    await api.deleteQuestion(id);
    await load();
    onVaultChanged();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <BackHeader
          title="My Knowledge Vault"
          subtitle={`${items.length} câu hỏi trong kho kiến thức`}
          onBack={onBack}
        />
        <button
          type="button"
          onClick={() => setShowCreate((v) => !v)}
          className="hero-gradient text-white px-5 py-2.5 rounded-full text-sm font-bold shadow-md"
        >
          {showCreate ? "Đóng form" : "+ Thêm câu hỏi"}
        </button>
      </div>

      {showCreate && (
        <form
          onSubmit={(e) => void handleCreate(e)}
          className="bg-surface-lowest dark:bg-slate-800 rounded-3xl p-6 craft-shadow space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              type="text"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              placeholder="Chủ đề (VD: Laravel Advanced)"
              className="bg-surface-low dark:bg-slate-900 rounded-xl px-4 py-3 text-sm"
            />
            <input
              type="text"
              value={form.topic_tag}
              onChange={(e) => setForm({ ...form, topic_tag: e.target.value })}
              placeholder="Tag (VD: Eloquent)"
              className="bg-surface-low dark:bg-slate-900 rounded-xl px-4 py-3 text-sm"
            />
          </div>
          <input
            type="text"
            required
            value={form.question}
            onChange={(e) => setForm({ ...form, question: e.target.value })}
            placeholder="Nội dung câu hỏi..."
            className="w-full bg-surface-low dark:bg-slate-900 rounded-xl px-4 py-3 text-sm"
          />
          <input
            type="text"
            value={form.hint}
            onChange={(e) => setForm({ ...form, hint: e.target.value })}
            placeholder="Gợi ý (tùy chọn)..."
            className="w-full bg-surface-low dark:bg-slate-900 rounded-xl px-4 py-3 text-sm"
          />
          <textarea
            required
            rows={3}
            value={form.answer}
            onChange={(e) => setForm({ ...form, answer: e.target.value })}
            placeholder="Đáp án chi tiết..."
            className="w-full bg-surface-low dark:bg-slate-900 rounded-xl px-4 py-3 text-sm"
          />
          <textarea
            rows={2}
            value={form.code_snippet}
            onChange={(e) => setForm({ ...form, code_snippet: e.target.value })}
            placeholder="Code minh họa (tùy chọn)..."
            className="w-full bg-surface-low dark:bg-slate-900 rounded-xl px-4 py-3 text-xs font-mono"
          />
          <button
            type="submit"
            className="hero-gradient text-white px-6 py-3 rounded-full text-sm font-bold"
          >
            Lưu câu hỏi mới
          </button>
        </form>
      )}

      <div className="flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Tìm kiếm câu hỏi, đáp án, tag..."
          className="flex-1 bg-surface-lowest dark:bg-slate-800 rounded-2xl px-4 py-3 text-sm craft-shadow"
        />
        <select
          value={selectedCat}
          onChange={(e) => setSelectedCat(e.target.value)}
          className="bg-surface-lowest dark:bg-slate-800 rounded-2xl px-4 py-3 text-sm font-semibold craft-shadow"
        >
          <option value="All">Tất cả chủ đề</option>
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-4">
        {items.map((item) => (
          <div
            key={item.id}
            className="bg-surface-low dark:bg-slate-800 rounded-3xl p-6 space-y-3"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                <span className="px-3 py-1 rounded-full bg-surface-container text-primary text-xs font-bold">
                  {item.category}
                </span>
                <span className="px-3 py-1 rounded-full bg-secondary-container text-on-secondary-container text-xs font-bold">
                  {item.topic_tag}
                </span>
                {item.is_mastered && (
                  <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
                    Đã thành thạo
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => void handleDelete(item.id)}
                className="text-on-surface-variant hover:text-primary p-1"
                title="Xóa câu hỏi"
              >
                <span className="material-symbols-outlined text-lg">delete</span>
              </button>
            </div>
            <h3 className="font-headline font-bold text-lg">{item.question}</h3>
            <p className="text-sm text-on-surface-variant dark:text-slate-300">{item.answer}</p>
            {item.code_snippet && (
              <pre className="bg-surface-lowest dark:bg-slate-900 rounded-xl p-3 text-xs font-mono overflow-x-auto">
                <code>{item.code_snippet}</code>
              </pre>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export const HistoryView: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const [sessions, setSessions] = useState<StudySessionRecord[]>([]);

  useEffect(() => {
    void api.getStudyHistory().then((res) => setSessions(res.items));
  }, []);

  return (
    <div className="space-y-6">
      <BackHeader
        title="Lịch sử học tập"
        subtitle="Các phiên ôn tập và lượng XP đã tích lũy"
        onBack={onBack}
      />
      <div className="space-y-3">
        {sessions.length === 0 ? (
          <div className="bg-surface-low dark:bg-slate-800 rounded-3xl p-8 text-center">
            Chưa có phiên học tập nào được ghi nhận.
          </div>
        ) : (
          sessions.map((s) => (
            <div
              key={s.id}
              className="bg-surface-low dark:bg-slate-800 rounded-2xl p-5 flex items-center justify-between gap-4"
            >
              <div>
                <p className="font-bold text-base">
                  {s.category} · <span className="uppercase text-xs text-primary">{s.mode}</span>
                </p>
                <p className="text-xs text-on-surface-variant dark:text-slate-400 mt-1">
                  Đúng {s.correct_count}/{s.total_questions} câu ·{" "}
                  {new Date(s.created_at).toLocaleString("vi-VN")}
                </p>
              </div>
              <span className="px-4 py-1.5 rounded-full hero-gradient text-white text-xs font-extrabold shrink-0">
                +{s.xp_earned} XP
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export const SettingsView: React.FC<{
  user: UserProfile;
  onBack: () => void;
  onUpdated: (user: UserProfile) => void;
  onDeleted?: () => void;
}> = ({ user, onBack, onUpdated, onDeleted }) => {
  const [username, setUsername] = useState(user.username);
  const [title, setTitle] = useState(user.title);
  const [dailyGoal, setDailyGoal] = useState(user.daily_goal);
  const [reminderTime, setReminderTime] = useState(user.reminder_time);
  const [reminderEnabled, setReminderEnabled] = useState(user.reminder_enabled);
  const [saved, setSaved] = useState(false);

  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [deleting, setDeleting] = useState(false);
  const isGuest = user.is_guest;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const updated = await api.updateProfile({
      username,
      title,
      daily_goal: dailyGoal,
      reminder_time: reminderTime,
      reminder_enabled: reminderEnabled,
    });
    onUpdated(updated);
    setSaved(true);
  };

  const handleDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setDeleteError("");
    if (!isGuest && !deletePassword) {
      setDeleteError("Vui lòng nhập mật khẩu để xác nhận xoá tài khoản");
      return;
    }
    setDeleting(true);
    try {
      await api.deleteAccount(isGuest ? undefined : deletePassword);
      onDeleted?.();
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : "Không thể xoá tài khoản");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto space-y-6">
      <BackHeader
        title="Cài đặt tài khoản & Lịch nhắc"
        subtitle="Tùy chỉnh mục tiêu ôn tập hằng ngày"
        onBack={onBack}
      />
      <form
        onSubmit={(e) => void handleSave(e)}
        className="bg-surface-lowest dark:bg-slate-800 rounded-[2rem] p-6 craft-shadow space-y-5"
      >
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider mb-1.5">
            Tên hiển thị
          </label>
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="w-full bg-surface-low dark:bg-slate-900 rounded-xl px-4 py-3 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider mb-1.5">
            Danh hiệu
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full bg-surface-low dark:bg-slate-900 rounded-xl px-4 py-3 text-sm"
          />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider mb-1.5">
              Mục tiêu câu/ngày
            </label>
            <input
              type="number"
              min={1}
              max={100}
              value={dailyGoal}
              onChange={(e) => setDailyGoal(Number(e.target.value))}
              className="w-full bg-surface-low dark:bg-slate-900 rounded-xl px-4 py-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider mb-1.5">
              Giờ nhắc ôn tập
            </label>
            <input
              type="time"
              value={reminderTime}
              onChange={(e) => setReminderTime(e.target.value)}
              className="w-full bg-surface-low dark:bg-slate-900 rounded-xl px-4 py-3 text-sm"
            />
          </div>
        </div>
        <label className="flex items-center gap-3 text-sm font-semibold">
          <input
            type="checkbox"
            checked={reminderEnabled}
            onChange={(e) => setReminderEnabled(e.target.checked)}
            className="w-4 h-4 accent-primary"
          />
          Bật nhắc lịch học tập hằng ngày
        </label>
        {saved && (
          <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">
            Đã lưu cài đặt thành công!
          </p>
        )}
        <button
          type="submit"
          className="w-full py-3.5 rounded-full hero-gradient text-white font-bold shadow-lg"
        >
          Lưu thay đổi
        </button>
      </form>

      <div className="bg-surface-lowest dark:bg-slate-800 rounded-[2rem] p-6 craft-shadow space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-headline font-bold text-base">Quyền riêng tư &amp; Dữ liệu</h3>
            <p className="text-xs text-on-surface-variant dark:text-slate-400">
              Xem cách Learning Lab lưu trữ và xử lý dữ liệu học tập
            </p>
          </div>
          <a
            href={`${import.meta.env.BASE_URL}privacy.html`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm font-bold text-primary hover:underline shrink-0"
          >
            Chính sách quyền riêng tư ↗
          </a>
        </div>

        <hr className="border-surface-container dark:border-slate-700" />

        {!confirmDelete ? (
          <div className="flex items-center justify-between gap-4">
            <div>
              <h3 className="font-headline font-bold text-base text-primary">Xoá tài khoản</h3>
              <p className="text-xs text-on-surface-variant dark:text-slate-400">
                Xoá vĩnh viễn tài khoản và toàn bộ câu hỏi, tiến độ SM-2, lịch sử học.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setConfirmDelete(true);
                setDeleteError("");
                setDeletePassword("");
              }}
              className="px-4 py-2 rounded-full border border-primary text-primary font-bold text-xs hover:bg-primary/10 shrink-0"
            >
              Xoá tài khoản
            </button>
          </div>
        ) : (
          <form onSubmit={(e) => void handleDeleteAccount(e)} className="space-y-3 bg-surface-low dark:bg-slate-900 rounded-2xl p-4">
            <p className="text-sm font-bold text-primary">
              Xác nhận xoá vĩnh viễn tài khoản
            </p>
            <p className="text-xs text-on-surface-variant dark:text-slate-300">
              Hành động này không thể hoàn tác. Toàn bộ dữ liệu học tập của bạn sẽ bị xoá khỏi hệ thống.
            </p>
            {!isGuest ? (
              <input
                type="password"
                value={deletePassword}
                onChange={(e) => setDeletePassword(e.target.value)}
                placeholder="Nhập lại mật khẩu để xác nhận"
                className="w-full bg-surface-lowest dark:bg-slate-800 rounded-xl px-4 py-2.5 text-sm"
              />
            ) : (
              <p className="text-xs italic text-on-surface-variant dark:text-slate-400">
                Tài khoản khách không cần nhập mật khẩu.
              </p>
            )}
            {deleteError && (
              <p className="text-xs font-bold text-primary">{deleteError}</p>
            )}
            <div className="flex gap-3">
              <button
                type="button"
                disabled={deleting}
                onClick={() => {
                  setConfirmDelete(false);
                  setDeleteError("");
                  setDeletePassword("");
                }}
                className="flex-1 py-2.5 rounded-full bg-surface-lowest dark:bg-slate-800 font-bold text-xs"
              >
                Huỷ
              </button>
              <button
                type="submit"
                disabled={deleting}
                className="flex-1 py-2.5 rounded-full bg-primary text-white font-bold text-xs disabled:opacity-60"
              >
                {deleting ? "Đang xoá..." : "Xác nhận xoá vĩnh viễn"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export const AuthView: React.FC<{
  onAuthenticated: (token: string, user: UserProfile) => void;
}> = ({ onAuthenticated }) => {
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [title, setTitle] = useState("Laravel Architect");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  // One request at a time for the whole form. A ref, not state: two clicks in one frame both see the old state.
  const busyRef = useRef(false);
  const [busy, setBusy] = useState<"submit" | "demo" | null>(null);

  const exclusive = async (kind: "submit" | "demo", action: () => Promise<void>) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(kind);
    try {
      await action();
    } finally {
      busyRef.current = false;
      setBusy(null);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    return exclusive("submit", async () => {
      setError("");
      try {
        const res = !isRegister
          ? await api.login(email, password)
          : await api.register({ email, username, password, title });
        onAuthenticated(res.access_token, res.user);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Đăng nhập thất bại");
      }
    });
  };

  const handleDemo = () =>
    exclusive("demo", async () => {
      setError("");
      try {
        const res = await api.guestLogin();
        onAuthenticated(res.access_token, res.user);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Không thể tạo tài khoản khách");
      }
    });

  return (
    <div className="max-w-md mx-auto bg-surface-lowest dark:bg-slate-800 rounded-[2rem] p-8 craft-shadow space-y-6">
      <div className="text-center space-y-1">
        <h2 className="font-headline font-extrabold text-2xl text-primary">
          {isRegister ? "Tạo tài khoản Learning Lab" : "Đăng nhập Learning Lab"}
        </h2>
        <p className="text-xs text-on-surface-variant dark:text-slate-400">
          Đồng bộ tiến độ học tập trên Web, Android và iOS
        </p>
      </div>

      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        {isRegister && (
          <>
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Tên của bạn"
              className="w-full bg-surface-low dark:bg-slate-900 rounded-xl px-4 py-3 text-sm"
            />
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Danh hiệu (VD: Laravel Architect)"
              className="w-full bg-surface-low dark:bg-slate-900 rounded-xl px-4 py-3 text-sm"
            />
          </>
        )}
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email"
          className="w-full bg-surface-low dark:bg-slate-900 rounded-xl px-4 py-3 text-sm"
        />
        <input
          type="password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Mật khẩu (tối thiểu 6 ký tự)"
          className="w-full bg-surface-low dark:bg-slate-900 rounded-xl px-4 py-3 text-sm"
        />
        {error && <p className="text-xs font-bold text-primary">{error}</p>}
        <button
          type="submit"
          disabled={busy !== null}
          className="w-full py-3.5 rounded-full hero-gradient text-white font-bold shadow-lg disabled:opacity-60"
        >
          {busy === "submit" ? "Đang xử lý..." : isRegister ? "Đăng ký & Bắt đầu học" : "Đăng nhập"}
        </button>
      </form>

      <div className="space-y-2.5 pt-2">
        <button
          type="button"
          onClick={() => void handleDemo()}
          disabled={busy !== null}
          className="w-full py-3 rounded-full bg-secondary-container text-on-secondary-container font-bold text-sm disabled:opacity-60"
        >
          {busy === "demo" ? "Đang tạo tài khoản khách..." : "Dùng thử không cần đăng ký"}
        </button>
        <button
          type="button"
          onClick={() => setIsRegister((v) => !v)}
          disabled={busy !== null}
          className="w-full text-xs font-bold text-on-surface-variant dark:text-slate-300 py-1 disabled:opacity-60"
        >
          {isRegister ? "Đã có tài khoản? Đăng nhập" : "Chưa có tài khoản? Đăng ký mới"}
        </button>
      </div>
    </div>
  );
};
