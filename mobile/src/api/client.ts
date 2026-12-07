import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";
import { Platform } from "react-native";
import type {
  AnalyzeResponse,
  AnalyzedCardDraft,
  QuestionItem,
  StatsOverview,
  StudyAnswerResponse,
  StudySessionRecord,
  UserProfile,
} from "../types";
import { readToken, writeToken } from "./tokenStorage";

const API_URL_KEY = "learning_lab_api_url";

/** Server URL baked in at build time (EAS profile env). Release builds use only this. */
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
  if (!canEditApiUrl) {
    if (!BUILD_API_URL) {
      throw new Error("Bản build thiếu EXPO_PUBLIC_API_URL: không biết địa chỉ server.");
    }
    return BUILD_API_URL;
  }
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

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const [baseUrl, token] = await Promise.all([getApiBaseUrl(), getStoredToken()]);
  const headers: Record<string, string> = {
    ...(init.headers as Record<string, string> | undefined),
  };
  if (init.body && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const res = await fetch(`${baseUrl}${path}`, { ...init, headers });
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
  return res.json() as Promise<T>;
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
