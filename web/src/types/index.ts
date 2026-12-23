export type TabKey = "learn" | "analyze" | "stats" | "profile";
export type ProfileSubView = "main" | "vault" | "library" | "history" | "settings";

export interface Badge {
  code: string;
  name: string;
  description: string;
  icon: string;
  unlocked: boolean;
  unlocked_at?: string | null;
}

export interface UserProfile {
  id: number;
  email: string;
  is_guest: boolean;
  username: string;
  title: string;
  avatar_url: string;
  xp: number;
  level: number;
  current_level_xp: number;
  next_level_xp: number;
  progress_percent: number;
  streak_days: number;
  last_study_date: string | null;
  daily_goal: number;
  reminder_time: string;
  reminder_enabled: boolean;
  preferred_topics: string[];
  /** False until the first-run guide is finished or skipped (P12). */
  onboarded: boolean;
  ai_provider: "builtin" | "gemini" | "openai";
  badges_unlocked: number;
  badges: Badge[];
  vault_count: number;
  completed_count: number;
}

export interface QuestionItem {
  id: number;
  category: string;
  topic_tag: string;
  question: string;
  hint: string;
  answer: string;
  code_snippet: string;
  options: string[];
  correct_index: number;
  difficulty: "beginner" | "intermediate" | "advanced";
  source_type: "seed" | "analyzer" | "manual";
  source_excerpt: string;
  is_mastered: boolean;
  times_reviewed: number;
  times_correct: number;
  repetitions: number;
  interval_days: number;
  ease_factor: number;
  next_review_at: string;
  created_at: string;
  updated_at: string;
}

export interface AnalyzedCardDraft {
  category: string;
  topic_tag: string;
  question: string;
  hint: string;
  answer: string;
  code_snippet: string;
  options: string[];
  correct_index: number;
  difficulty: "beginner" | "intermediate" | "advanced";
  source_type: "analyzer";
}

export interface AnalyzeResponse {
  provider_used: string;
  accuracy_score: number;
  detected_topics: string[];
  cards: AnalyzedCardDraft[];
  total_generated_all_time: number;
  total_sources_analyzed: number;
}

export interface StudyAnswerResponse {
  is_correct: boolean;
  quality: number;
  xp_earned: number;
  total_xp: number;
  level: number;
  current_level_xp: number;
  next_level_xp: number;
  progress_percent: number;
  streak_days: number;
  next_review_at: string;
  interval_days: number;
  is_mastered: boolean;
  question: QuestionItem;
  unlocked_badges: Badge[];
}

export interface StudySessionRecord {
  id: number;
  mode: string;
  category: string;
  total_questions: number;
  correct_count: number;
  xp_earned: number;
  duration_seconds: number;
  created_at: string;
}

export interface StatsOverview {
  xp: number;
  level: number;
  current_level_xp: number;
  next_level_xp: number;
  progress_percent: number;
  streak_days: number;
  daily_goal: number;
  today_reviews: number;
  reminder_time: string;
  reminder_enabled: boolean;
  total_questions: number;
  mastered_count: number;
  due_now_count: number;
  total_reviews: number;
  accuracy_rate: number;
  weekly_activity: { date: string; label: string; reviews: number; xp: number }[];
  topic_breakdown: { category: string; total: number; mastered: number; due_now: number }[];
  schedule_days: { date: string; label: string; due_count: number }[];
}

/** A built-in question pack (GET /api/packs). installed_count counts the pack's cards already in the Vault. */
export interface ContentPack {
  id: string;
  title: string;
  description: string;
  category: string;
  question_count: number;
  installed_count: number;
  study_plan?: { day: string; name: string; goal: string; minutes: number; question_count: number; reviewed_count: number }[];
  references?: { title: string; note: string; url: string }[];
}

export interface PackInstallResponse {
  pack: ContentPack;
  added: number;
  unlocked_badges: Badge[];
}
