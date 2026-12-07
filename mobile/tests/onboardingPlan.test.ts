import assert from "node:assert/strict";
import test from "node:test";
import {
  ONBOARDING_STEPS,
  STEP_TAP_GUARD_MS,
  acceptsStepTap,
  finishPayload,
  guideSignInAction,
  initialGoal,
  needsOnboarding,
  previousStep,
  topicsForPacks,
} from "../src/onboarding/onboardingPlan.ts";
import type { ContentPack } from "../src/types/index.ts";

const pack = (id: string, category: string): ContentPack => ({
  id,
  title: id,
  description: "",
  category,
  question_count: 12,
  installed_count: 0,
});
const PACKS = [
  pack("php-basics", "PHP Basics"),
  pack("oop", "OOP & Design Patterns"),
  pack("solid", "SOLID Principles"),
  pack("design-patterns", "OOP & Design Patterns"),
];

test("the reminder time is the last step", () => {
  assert.deepEqual(ONBOARDING_STEPS, ["topics", "goal", "reminder"]);
});

test("the guide shows only when the API says it is not done", () => {
  assert.equal(needsOnboarding({ onboarded: false }), true);
  assert.equal(needsOnboarding({ onboarded: true }), false);
});

test("an API without P12 sends no `onboarded`: the guide must not lock everyone out (review P12 M1)", () => {
  assert.equal(needsOnboarding({}), false);
});

test("the second tap of a double tap right after a step change is ignored (review P12 S1)", () => {
  const changedAt = 10_000;
  assert.equal(acceptsStepTap(changedAt, changedAt + 60), false);
  assert.equal(acceptsStepTap(changedAt, changedAt + STEP_TAP_GUARD_MS - 1), false);
  assert.equal(acceptsStepTap(changedAt, changedAt + STEP_TAP_GUARD_MS), true);
  assert.equal(acceptsStepTap(0, Date.now()), true);
});

test("Android Back goes to the previous step, and leaves the app from the first (review P12 S2)", () => {
  assert.equal(previousStep(2), 1);
  assert.equal(previousStep(1), 0);
  assert.equal(previousStep(0), null);
});

test("topics follow library order and two packs of one category give it once", () => {
  assert.deepEqual(topicsForPacks(PACKS, ["design-patterns", "php-basics", "oop"]), ["PHP Basics", "OOP & Design Patterns"]);
  assert.deepEqual(topicsForPacks(PACKS, []), []);
});

test("the preselected goal is the account's own when it is a choice", () => {
  assert.equal(initialGoal(20), 20);
  assert.equal(initialGoal(37), 10);
});

test("finishing sends one body: topics only when chosen, reminder time only when on", () => {
  assert.deepEqual(finishPayload({ topics: [], dailyGoal: 5 }), { onboarded: true, daily_goal: 5 });
  assert.deepEqual(
    finishPayload({ topics: ["SOLID Principles"], dailyGoal: 10, reminder: { enabled: true, time: "21:30" } }),
    { onboarded: true, daily_goal: 10, preferred_topics: ["SOLID Principles"], reminder_enabled: true, reminder_time: "21:30" }
  );
  assert.deepEqual(finishPayload({ topics: [], dailyGoal: 10, reminder: { enabled: false, time: "20:00" } }), {
    onboarded: true,
    daily_goal: 10,
    reminder_enabled: false,
  });
});

test("the guide's sign-in link deletes only a guest that is still in the guide (review P12b S1)", () => {
  assert.equal(guideSignInAction({ is_guest: true, onboarded: false, xp: 0 }), "delete-guest");
  // In the guide but with progress (a guest made by a build without the guide): sign out, keep it on the server.
  assert.equal(guideSignInAction({ is_guest: true, onboarded: false, xp: 30 }), "sign-out");
  // Another tab finished the guide with this guest and may have studied since: keep it, just close the guide.
  assert.equal(guideSignInAction({ is_guest: true, onboarded: true, xp: 30 }), "close-guide");
  assert.equal(guideSignInAction({ is_guest: false, onboarded: true }), "close-guide");
  assert.equal(guideSignInAction({ is_guest: true }), "close-guide");
  assert.equal(guideSignInAction({ is_guest: false, onboarded: false }), "sign-out");
  // The account no longer exists (401): nothing to delete.
  assert.equal(guideSignInAction(null), "sign-out");
});
