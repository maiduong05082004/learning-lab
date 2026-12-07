import assert from "node:assert/strict";
import test from "node:test";
import { parseReminderTime, reminderContent } from "../src/notifications/reminderSchedule.ts";

test("parses valid HH:MM times", () => {
  assert.deepEqual(parseReminderTime("20:00"), { hour: 20, minute: 0 });
  assert.deepEqual(parseReminderTime("7:05"), { hour: 7, minute: 5 });
  assert.deepEqual(parseReminderTime(" 23:59 "), { hour: 23, minute: 59 });
  assert.deepEqual(parseReminderTime("00:00"), { hour: 0, minute: 0 });
});

test("rejects out-of-range or malformed times", () => {
  for (const value of ["24:00", "12:60", "25:99", "8h30", "", "12:5", "-1:00", "ab:cd"]) {
    assert.equal(parseReminderTime(value), null, value);
  }
});

test("reminder body mentions the due count only when there are due cards", () => {
  assert.match(reminderContent(7).body, /7 câu đến hạn/);
  assert.doesNotMatch(reminderContent(0).body, /\d+ câu/);
  assert.ok(reminderContent(0).title.length > 0);
});
