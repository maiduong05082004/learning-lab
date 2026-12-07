import type {
  AnalyzeResponse,
  AnalyzedCardDraft,
  QuestionItem,
  StatsOverview,
  StudyAnswerResponse,
  StudySessionRecord,
  UserProfile,
} from "../types";

const TOKEN_STORAGE_KEY = "learning_lab_token";

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/** True when the server rejected the stored token, as opposed to a network or server failure. */
export function isAuthError(err: unknown): boolean {
  return err instanceof ApiError && err.status === 401;
}

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(init.headers);
  if (!headers.has("Content-Type") && init.body) {
    headers.set("Content-Type", "application/json");
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const res = await fetch(path, { ...init, headers });
  if (!res.ok) {
    let detail = `HTTP ${res.status}`;
    try {
      const errBody = await res.json();
      if (typeof errBody?.detail === "string" && errBody.detail) {
        detail = errBody.detail;
      } else if (Array.isArray(errBody?.detail) && typeof errBody.detail[0]?.msg === "string") {
        detail = errBody.detail[0].msg;
      }
    } catch {
      // ignore non-json error body
    }
    throw new ApiError(detail, res.status);
  }
  return res.json() as Promise<T>;
}

export const api = {
  guestLogin: () =>
    request<{ access_token: string; user: UserProfile }>("/api/auth/guest", {
      method: "POST",
    }),

  login: (email: string, password: string) =>
    request<{ access_token: string; user: UserProfile }>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),

  register: (payload: { email: string; username: string; password: string; title: string }) =>
    request<{ access_token: string; user: UserProfile }>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  upgradeGuest: (payload: { email: string; username: string; password: string; title?: string }) =>
    request<{ access_token: string; user: UserProfile }>("/api/auth/upgrade", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  getMe: () => request<UserProfile>("/api/auth/me"),

  updateProfile: (payload: Partial<UserProfile>) =>
    request<UserProfile>("/api/auth/me", {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  deleteAccount: (password?: string) =>
    request<{ deleted: boolean }>("/api/auth/me", {
      method: "DELETE",
      body: JSON.stringify(password ? { password } : {}),
    }),

  listQuestions: (params?: { category?: string; search?: string; due_only?: boolean }) => {
    const qs = new URLSearchParams();
    if (params?.category && params.category !== "All") qs.set("category", params.category);
    if (params?.search) qs.set("search", params.search);
    if (params?.due_only) qs.set("due_only", "true");
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    return request<{ items: QuestionItem[]; total: number; categories: string[] }>(
      `/api/questions${suffix}`
    );
  },

  createQuestion: (payload: {
    category: string;
    topic_tag: string;
    question: string;
    hint: string;
    answer: string;
    code_snippet?: string;
    difficulty?: string;
  }) =>
    request<{ question: QuestionItem }>("/api/questions", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  deleteQuestion: (id: number) =>
    request<{ deleted: boolean }>(`/api/questions/${id}`, { method: "DELETE" }),

  analyzeContent: (payload: { raw_text: string; max_questions?: number; preferred_category?: string }) =>
    request<AnalyzeResponse>("/api/analyze", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  bulkSaveCards: (questions: AnalyzedCardDraft[]) =>
    request<{ saved: QuestionItem[]; count: number }>("/api/questions/bulk", {
      method: "POST",
      body: JSON.stringify({ questions }),
    }),

  getStudyQueue: (params?: { mode?: "due" | "all"; category?: string; limit?: number }) => {
    const qs = new URLSearchParams();
    if (params?.mode) qs.set("mode", params.mode);
    if (params?.category && params.category !== "All") qs.set("category", params.category);
    if (params?.limit) qs.set("limit", String(params.limit));
    return request<{ items: QuestionItem[]; due_count: number; is_fallback_practice: boolean }>(
      `/api/study/queue?${qs.toString()}`
    );
  },

  submitAnswer: (payload: {
    question_id: number;
    quality: number;
    selected_option_index?: number;
    mode: "flashcard" | "quiz" | "due_review";
  }) =>
    request<StudyAnswerResponse>("/api/study/answer", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  completeSession: (payload: {
    mode: "flashcard" | "quiz" | "due_review";
    category: string;
    total_questions: number;
    correct_count: number;
    xp_earned: number;
    duration_seconds: number;
  }) =>
    request<StudySessionRecord>("/api/study/sessions", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  getStudyHistory: () => request<{ items: StudySessionRecord[] }>("/api/study/history"),

  getStatsOverview: () => request<StatsOverview>("/api/stats/overview"),
};
