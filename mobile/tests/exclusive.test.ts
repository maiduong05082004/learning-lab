import assert from "node:assert/strict";
import test from "node:test";
import { runExclusive, type BusyLock } from "../src/hooks/exclusive.ts";

const deferred = () => {
  let resolve!: () => void;
  let reject!: (err: Error) => void;
  const promise = new Promise<void>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
};

test("a double tap sends one request", async () => {
  const lock: BusyLock = { current: false };
  const gate = deferred();
  let calls = 0;
  const tap = () =>
    runExclusive(lock, async () => {
      calls++;
      await gate.promise;
    });
  const first = tap();
  const second = tap();
  assert.equal(await second, false);
  gate.resolve();
  assert.equal(await first, true);
  assert.equal(calls, 1);
});

test("another button of the same form is ignored while a request is in flight", async () => {
  const lock: BusyLock = { current: false };
  const gate = deferred();
  const sent: string[] = [];
  const login = runExclusive(lock, async () => {
    sent.push("login");
    await gate.promise;
  });
  assert.equal(await runExclusive(lock, async () => void sent.push("guest")), false);
  gate.resolve();
  await login;
  assert.deepEqual(sent, ["login"]);
});

test("the form works again after a request finishes or fails", async () => {
  const lock: BusyLock = { current: false };
  const failing = deferred();
  const attempt = runExclusive(lock, () => failing.promise);
  failing.reject(new Error("Email đã được đăng ký"));
  await assert.rejects(attempt, /Email đã được đăng ký/);
  assert.equal(lock.current, false);
  let retried = false;
  assert.equal(await runExclusive(lock, async () => void (retried = true)), true);
  assert.equal(retried, true);
});
