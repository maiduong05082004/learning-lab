import type { ContentPack, UserProfile } from "../types";

export type OnboardingStep = "topics" | "goal" | "reminder";

export interface GoalChoice {
  value: number;
  label: string;
  hint: string;
}

export const GOAL_CHOICES: GoalChoice[] = [
  { value: 5, label: "Nhẹ nhàng", hint: "5 câu/ngày, khoảng 3 phút" },
  { value: 10, label: "Đều đặn", hint: "10 câu/ngày, khoảng 7 phút" },
  { value: 20, label: "Tăng tốc", hint: "20 câu/ngày, khoảng 15 phút" },
];

export const REMINDER_TIMES = ["07:00", "12:30", "20:00", "21:30"];

/** The reminder time comes last: picking one is when the app asks for notification permission. */
export const ONBOARDING_STEPS: OnboardingStep[] = ["topics", "goal", "reminder"];

/**
 * Show the guide only when the API says it is not done. An API without P12 (an older deploy, a rollback) sends no
 * `onboarded` at all: treat that as done, otherwise nobody could get past the guide (review P12 M1).
 */
export const needsOnboarding = (user: Partial<Pick<UserProfile, "onboarded">>): boolean => user.onboarded === false;

/**
 * What the guide's "Đăng nhập" link does, from the account as the server sees it now (null: the account no longer
 * exists). Only a guest still in the guide is deleted, never one that has finished it and may have progress
 * (review P12b S1). Same rule as web/src/onboarding/needsOnboarding.ts.
 */
export function guideSignInAction(
  me: Partial<Pick<UserProfile, "is_guest" | "onboarded" | "xp">> | null
): "close-guide" | "delete-guest" | "sign-out" {
  if (me === null) return "sign-out";
  if (me.onboarded !== false) return "close-guide";
  // A guest from a build without the guide can be in it with progress already (review P12b N5): never delete that.
  return me.is_guest === true && me.xp === 0 ? "delete-guest" : "sign-out";
}

/** Taps on the main button this soon after the step changed are the second half of a double tap (review P12 S1). */
export const STEP_TAP_GUARD_MS = 400;

/** Whether a tap on the main button counts: the footer looks the same on every step, so a double tap lands twice. */
export const acceptsStepTap = (stepChangedAt: number, now: number): boolean => now - stepChangedAt >= STEP_TAP_GUARD_MS;

/** The step Android Back goes to, or null on the first step (Back then leaves the app as usual). */
export const previousStep = (stepIndex: number): number | null => (stepIndex > 0 ? stepIndex - 1 : null);

/** The goal to preselect: the account's own goal when it is one of the choices, otherwise "Đều đặn". */
export function initialGoal(current: number): number {
  return GOAL_CHOICES.some((g) => g.value === current) ? current : 10;
}

/** Learn categories of the chosen packs, in library order and without repeats (two packs share one). */
export function topicsForPacks(packs: ContentPack[], selectedIds: string[]): string[] {
  const topics: string[] = [];
  for (const pack of packs) {
    if (selectedIds.includes(pack.id) && !topics.includes(pack.category)) topics.push(pack.category);
  }
  return topics;
}

export interface OnboardingChoices {
  topics: string[];
  dailyGoal: number;
  reminder?: { enabled: boolean; time: string };
}

export interface FinishBody {
  onboarded: true;
  daily_goal: number;
  preferred_topics?: string[];
  reminder_enabled?: boolean;
  reminder_time?: string;
}

/** The single PATCH /api/auth/me body that finishes the guide. Topics are only replaced when some were chosen. */
export function finishPayload(choices: OnboardingChoices): FinishBody {
  const body: FinishBody = { onboarded: true, daily_goal: choices.dailyGoal };
  if (choices.topics.length > 0) body.preferred_topics = choices.topics;
  if (choices.reminder) {
    body.reminder_enabled = choices.reminder.enabled;
    if (choices.reminder.enabled) body.reminder_time = choices.reminder.time;
  }
  return body;
}
