import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";
import { Platform } from "react-native";
import type {
  AnalyzeResponse,
  AnalyzedCardDraft,
  ContentPack,
  PackInstallResponse,
  QuestionItem,
  StatsOverview,
  StudyAnswerResponse,
  StudySessionRecord,
  UserProfile,
} from "../types";
import { releaseApiUrl } from "./releaseApiUrl";
import { readToken, writeToken } from "./tokenStorage";

const API_URL_KEY = "learning_lab_api_url";

/** Server URL baked in at build time (EAS profile env). Release builds use only this, over HTTPS only. */
const BUILD_API_URL = (process.env.EXPO_PUBLIC_API_URL ?? "").replace(/\/+$/, "");

/** Only development builds let the user point the app at another server (LAN IP, emulator). */
export const canEditApiUrl = __DEV__;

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

export function inferDefaultApiUrl(): string {
  if (BUILD_API_URL) return BUILD_API_URL;

  // When running inside Expo Go on a real Android/iOS device, derive the host IP from Metro
  const hostUri = Constants.expoConfig?.hostUri;
  if (hostUri && Platform.OS !== "web") {
    const host = hostUri.split(":")[0];
    if (host && host !== "localhost" && host !== "127.0.0.1") {
      return `http://${host}:8000`;
    }
  }

  if (Platform.OS === "android") {
    return "http://10.0.2.2:8000";
  }
  return "http://127.0.0.1:8000";
}

let cachedBaseUrl: string | null = null;
let cachedToken: string | null = null;

export async function getApiBaseUrl(): Promise<string> {
  if (cachedBaseUrl) return cachedBaseUrl;
  if (!canEditApiUrl) return releaseApiUrl(BUILD_API_URL);
  const saved = await AsyncStorage.getItem(API_URL_KEY);
  cachedBaseUrl = (saved || inferDefaultApiUrl()).replace(/\/+$/, "");
  return cachedBaseUrl;
}

export async function setApiBaseUrl(url: string): Promise<string> {
  if (!canEditApiUrl) throw new Error("Bản phát hành không cho đổi server.");
  const cleaned = url.trim().replace(/\/+$/, "");
  cachedBaseUrl = cleaned;
  await AsyncStorage.setItem(API_URL_KEY, cleaned);
  return cleaned;
}

export async function getStoredToken(): Promise<string | null> {
  if (cachedToken !== null) return cachedToken;
  cachedToken = await readToken();
  return cachedToken;
}

export async function setStoredToken(token: string | null): Promise<void> {
  cachedToken = token;
  await writeToken(token);
}

const DELETE_ACCOUNT_TIMEOUT_MS = 5000;

type ApiRequestInit = RequestInit & { timeoutMs?: number };

async function request<T>(path: string, init: ApiRequestInit = {}): Promise<T> {
  const { timeoutMs, ...fetchInit } = init;
  const [baseUrl, token] = await Promise.all([getApiBaseUrl(), getStoredToken()]);
  const headers: Record<string, string> = {
    ...(fetchInit.headers as Record<string, string> | undefined),
  };
  if (fetchInit.body && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  let controller: AbortController | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let onCallerAbort: (() => void) | undefined;
  let timedOut = false;
  if (timeoutMs !== undefined && timeoutMs > 0) {
    controller = new AbortController();
    if (fetchInit.signal) {
      if (fetchInit.signal.aborted) {
        controller.abort(fetchInit.signal.reason);
      } else {
        onCallerAbort = () => controller?.abort(fetchInit.signal?.reason);
        fetchInit.signal.addEventListener("abort", onCallerAbort, { once: true });
      }
    }
    timer = setTimeout(() => {
      timedOut = true;
      controller?.abort();
    }, timeoutMs);
  }

  try {
    const res = await fetch(`${baseUrl}${path}`, {
      ...fetchInit,
      headers,
      signal: controller ? controller.signal : fetchInit.signal,
    });
    if (!res.ok) {
      let detail = `HTTP ${res.status}`;
      try {
        const errBody = await res.json();
        if (typeof errBody.detail === "string") {
          detail = errBody.detail;
        } else if (Array.isArray(errBody.detail) && typeof errBody.detail[0]?.msg === "string") {
          // FastAPI 422: list of validation errors; show the first one
          detail = errBody.detail[0].msg;
        }
      } catch {
        // non-JSON error body: keep the HTTP status as the message
      }
      throw new ApiError(detail, res.status);
    }
    return (await res.json()) as T;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    const errName = typeof err === "object" && err !== null ? (err as { name?: unknown }).name : undefined;
    const errMsg = typeof err === "object" && err !== null ? (err as { message?: unknown }).message : undefined;
    if (errName === "AbortError" || errName === "TimeoutError") {
      if (fetchInit.signal?.aborted && !timedOut) throw err;
      throw new ApiError("Máy chủ phản hồi quá lâu, vui lòng thử lại.", 0);
    }
    if (
      err instanceof TypeError ||
      errName === "TypeError" ||
      (typeof errMsg === "string" && /network|fetch/i.test(errMsg))
    ) {
      throw new ApiError("Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.", 0);
    }
    throw err;
  } finally {
    if (timer !== undefined) clearTimeout(timer);
    if (onCallerAbort && fetchInit.signal) {
      fetchInit.signal.removeEventListener("abort", onCallerAbort);
    }
  }
}

export const mobileApi = {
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
      timeoutMs: DELETE_ACCOUNT_TIMEOUT_MS,
    }),

  listQuestions: (params?: { category?: string; search?: string }) => {
    const qs = new URLSearchParams();
    if (params?.category && params.category !== "All") qs.set("category", params.category);
    if (params?.search) qs.set("search", params.search);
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
  }) =>
    request<{ question: QuestionItem }>("/api/questions", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  deleteQuestion: (id: number) =>
    request<{ deleted: boolean }>(`/api/questions/${id}`, { method: "DELETE" }),

  analyzeContent: (payload: { raw_text: string; max_questions?: number }) =>
    request<AnalyzeResponse>("/api/analyze", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  bulkSaveCards: (questions: AnalyzedCardDraft[]) =>
    request<{ saved: QuestionItem[]; count: number }>("/api/questions/bulk", {
      method: "POST",
      body: JSON.stringify({ questions }),
    }),

  getStudyQueue: (params?: { mode?: "due" | "all" | "weak"; category?: string; limit?: number; topic_prefix?: string }) => {
    const qs = new URLSearchParams();
    if (params?.mode) qs.set("mode", params.mode);
    if (params?.category && params.category !== "All") qs.set("category", params.category);
    if (params?.limit) qs.set("limit", String(params.limit));
    if (params?.topic_prefix) qs.set("topic_prefix", params.topic_prefix);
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

  listPacks: () => request<{ items: ContentPack[] }>("/api/packs"),

  installPack: (packId: string) =>
    request<PackInstallResponse>(`/api/packs/${encodeURIComponent(packId)}/install`, { method: "POST" }),
};
