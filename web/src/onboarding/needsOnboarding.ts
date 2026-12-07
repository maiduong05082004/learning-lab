import type { UserProfile } from "../types";

/**
 * Show the first-run guide only when the API says it is not done. An API without P12 (an older deploy, a rollback)
 * sends no `onboarded` at all: treat that as done, otherwise nobody could get past the guide (review P12 M1).
 * Same rule as mobile/src/onboarding/onboardingPlan.ts.
 */
export const needsOnboarding = (user: Partial<Pick<UserProfile, "onboarded">>): boolean => user.onboarded === false;

/**
 * What the guide's "Đăng nhập" link does, from the account as the server sees it now (null: the account no longer
 * exists). Only a guest still in the guide is deleted: another tab may have finished the guide with this same guest
 * and studied since, and that progress must not be lost (review P12b S1). Same rule as mobile.
 */
export function guideSignInAction(
  me: Partial<Pick<UserProfile, "is_guest" | "onboarded" | "xp">> | null
): "close-guide" | "delete-guest" | "sign-out" {
  if (me === null) return "sign-out";
  if (me.onboarded !== false) return "close-guide";
  // A guest from a build without the guide can be in it with progress already (review P12b N5): never delete that.
  return me.is_guest === true && me.xp === 0 ? "delete-guest" : "sign-out";
}
