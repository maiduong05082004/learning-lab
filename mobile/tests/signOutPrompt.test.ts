import assert from "node:assert/strict";
import test from "node:test";
import { getSignOutPromptConfig } from "../src/auth/signOutPrompt.ts";

test("getSignOutPromptConfig warns guest accounts with keep-progress option and server deletion notice", () => {
  const cfg = getSignOutPromptConfig(true);
  assert.equal(cfg.kind, "guest");
  assert.equal(cfg.title, "Tài khoản khách chưa lưu, đăng xuất sẽ mất tiến độ");
  assert.match(cfg.message, /xoá khỏi máy chủ/);
  assert.equal(cfg.keepProgressLabel, "Tạo tài khoản để giữ");
  assert.equal(cfg.confirmLabel, "Vẫn đăng xuất");
  assert.equal(cfg.cancelLabel, "Huỷ");
});

test("getSignOutPromptConfig asks simple confirmation for registered accounts", () => {
  const cfg = getSignOutPromptConfig(false);
  assert.equal(cfg.kind, "registered");
  assert.equal(cfg.confirmLabel, "Đăng xuất");
  assert.equal(cfg.cancelLabel, "Huỷ");
  assert.equal(cfg.keepProgressLabel, undefined);
});
