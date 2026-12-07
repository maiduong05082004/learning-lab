import assert from "node:assert/strict";
import test from "node:test";
import { createGradeLock } from "../src/learn/gradeLock.ts";

test("a card whose answer came back cannot be graded again until another card is on screen (review P13 M2)", () => {
  const lock = createGradeLock();
  assert.equal(lock.take(), true);
  assert.equal(lock.take(), false, "second key press while the answer is on its way");
  lock.settle(true);
  assert.equal(lock.take(), false, "second key press after the answer came back, before React re-rendered");
  lock.release();
  assert.equal(lock.take(), true, "the next card can be graded");
});

test("a failed answer gives the lock back so that the learner can try again", () => {
  const lock = createGradeLock();
  assert.equal(lock.take(), true);
  lock.settle(false);
  assert.equal(lock.take(), true);
});
