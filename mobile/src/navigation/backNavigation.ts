import type { ProfileSubView, TabKey } from "../types";

export interface NavState {
  activeTab: TabKey;
  subView: ProfileSubView;
}

/**
 * Where the Android back button goes from `state`, or null to let the OS handle it (leave the app).
 * Profile sub-screens return to Profile; any other tab returns to Learn; Learn exits.
 */
export function resolveBack(state: NavState): NavState | null {
  if (state.activeTab === "profile" && state.subView !== "main") {
    return { activeTab: "profile", subView: "main" };
  }
  if (state.activeTab !== "learn") {
    return { activeTab: "learn", subView: "main" };
  }
  return null;
}
