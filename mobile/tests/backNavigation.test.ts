import assert from "node:assert/strict";
import test from "node:test";
import { resolveBack, type NavState } from "../src/navigation/backNavigation.ts";

const tabs = ["learn", "analyze", "stats", "profile"] as const;
const subViews = ["main", "vault", "library", "history", "settings"] as const;

test("profile sub-screens go back to the profile screen", () => {
  for (const subView of subViews.filter((s) => s !== "main")) {
    assert.deepEqual(resolveBack({ activeTab: "profile", subView }), {
      activeTab: "profile",
      subView: "main",
    });
  }
});

test("other tabs go back to Learn", () => {
  for (const activeTab of ["analyze", "stats", "profile"] as const) {
    assert.deepEqual(resolveBack({ activeTab, subView: "main" }), {
      activeTab: "learn",
      subView: "main",
    });
  }
});

test("Learn hands the back press to the OS (leave the app)", () => {
  for (const subView of subViews) {
    assert.equal(resolveBack({ activeTab: "learn", subView }), null);
  }
});

test("repeated back presses always leave the app within 3 presses", () => {
  for (const activeTab of tabs) {
    for (const subView of subViews) {
      let state: NavState | null = { activeTab, subView };
      let presses = 0;
      while (state && presses < 10) {
        state = resolveBack(state);
        presses++;
      }
      assert.ok(presses <= 3, `${activeTab}/${subView} took ${presses} presses`);
    }
  }
});
