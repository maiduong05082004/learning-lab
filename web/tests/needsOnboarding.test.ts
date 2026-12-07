import assert from "node:assert/strict";
import test from "node:test";
import { guideSignInAction, needsOnboarding } from "../src/onboarding/needsOnboarding.ts";

test("the guide shows only when the API says it is not done", () => {
  assert.equal(needsOnboarding({ onboarded: false }), true);
  assert.equal(needsOnboarding({ onboarded: true }), false);
});

test("an API without P12 sends no `onboarded`: the guide must not lock everyone out (review P12 M1)", () => {
  assert.equal(needsOnboarding({}), false);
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
