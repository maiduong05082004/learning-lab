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

const TOKEN_KEY = "learning_lab_mobile_token";
const API_URL_KEY = "learning_lab_api_url";

export function inferDefaultApiUrl(): string {
  const envUrl = process.env.EXPO_PUBLIC_API_URL;
  if (envUrl) return envUrl.replace(/\/+$/, "");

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
  const saved = await AsyncStorage.getItem(API_URL_KEY);
  cachedBaseUrl = (saved || inferDefaultApiUrl()).replace(/\/+$/, "");
  return cachedBaseUrl;
}

export async function setApiBaseUrl(url: string): Promise<string> {
  const cleaned = url.trim().replace(/\/+$/, "");
  cachedBaseUrl = cleaned;
  await AsyncStorage.setItem(API_URL_KEY, cleaned);
  return cleaned;
}

export async function getStoredToken(): Promise<string | null> {
  if (cachedToken !== null) return cachedToken;
  cachedToken = await AsyncStorage.getItem(TOKEN_KEY);
  return cachedToken;
}

export async function setStoredToken(token: string | null): Promise<void> {
  cachedToken = token;
  if (token) {
    await AsyncStorage.setItem(TOKEN_KEY, token);
  } else {
    await AsyncStorage.removeItem(TOKEN_KEY);
  }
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
      detail = errBody.detail || detail;
    } catch {
      // ignore non-json error response
    }
    throw new Error(detail);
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

  getMe: () => request<UserProfile>("/api/auth/me"),

  updateProfile: (payload: Partial<UserProfile>) =>
    request<UserProfile>("/api/auth/me", {
      method: "PATCH",
      body: JSON.stringify(payload),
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
