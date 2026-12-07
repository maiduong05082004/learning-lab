import assert from "node:assert/strict";
import test from "node:test";
import { claimShortcutKey, optionIndexForKey } from "../src/learn/shortcuts.ts";

/** A key press on `target`; `prevented` records whether the browser default was stopped. */
function press(key: string, target: object | null, extra: Partial<{ repeat: boolean; ctrlKey: boolean }> = {}) {
  const e = {
    key,
    target: target as EventTarget | null,
    repeat: extra.repeat ?? false,
    altKey: false,
    ctrlKey: extra.ctrlKey ?? false,
    metaKey: false,
    prevented: false,
    preventDefault() {
      e.prevented = true;
    },
  };
  return e;
}

const body = { tagName: "BODY" };
const filterButton = { tagName: "BUTTON" };
const otherButton = { tagName: "BUTTON" };

test("Space/Enter on a clicked button drive the card and do not press the button again (review P13 M1)", () => {
  for (const key of [" ", "Enter"]) {
    const e = press(key, filterButton);
    assert.equal(claimShortcutKey(e, filterButton), true, key);
    assert.equal(e.prevented, true, `${key} must not reach the clicked button`);
  }
});

test("Space/Enter on a button reached with Tab keep pressing that button", () => {
  for (const key of [" ", "Enter"]) {
    const e = press(key, otherButton);
    assert.equal(claimShortcutKey(e, filterButton), false, key);
    assert.equal(e.prevented, false);
    assert.equal(claimShortcutKey(press(key, otherButton), null), false, `${key} with nothing clicked`);
  }
});

test("other keys on a focused button still work as shortcuts, without blocking the browser", () => {
  const e = press("2", otherButton);
  assert.equal(claimShortcutKey(e, null), true);
  assert.equal(e.prevented, false);
});

test("typing in a field, held-down repeats and modifier combinations are left alone", () => {
  for (const tagName of ["INPUT", "TEXTAREA", "SELECT"]) {
    assert.equal(claimShortcutKey(press(" ", { tagName }), null), false, tagName);
  }
  assert.equal(claimShortcutKey(press("a", { tagName: "DIV", isContentEditable: true }), null), false);
  assert.equal(claimShortcutKey(press(" ", body, { repeat: true }), null), false);
  assert.equal(claimShortcutKey(press("1", body, { ctrlKey: true }), null), false);
  assert.equal(claimShortcutKey(press(" ", body), null), true);
  assert.equal(claimShortcutKey(press("Enter", null), null), true);
});

test("quiz options answer to 1–4 and A–D", () => {
  assert.deepEqual(["1", "4", "a", "D", "e", "5", "Enter"].map(optionIndexForKey), [0, 3, 0, 3, null, null, null]);
});
