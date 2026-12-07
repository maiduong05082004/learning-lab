import assert from "node:assert/strict";
import test from "node:test";
import { releaseApiUrl } from "../src/api/releaseApiUrl.ts";

test("accepts https URLs and drops trailing slashes", () => {
  assert.equal(releaseApiUrl("https://api.example.com"), "https://api.example.com");
  assert.equal(releaseApiUrl("https://api.example.com/"), "https://api.example.com");
  assert.equal(releaseApiUrl(" https://example.com/learning/// "), "https://example.com/learning");
  assert.equal(releaseApiUrl("HTTPS://Example.com:8443"), "HTTPS://Example.com:8443");
});

test("a missing URL is a clear build error", () => {
  for (const raw of [undefined, "", "   ", "/"]) {
    assert.throws(() => releaseApiUrl(raw), /thiếu EXPO_PUBLIC_API_URL/, String(raw));
  }
});

test("plain http is refused, so passwords and tokens never travel unencrypted", () => {
  for (const raw of ["http://api.example.com", "HTTP://api.example.com", "http://10.0.2.2:8000"]) {
    assert.throws(() => releaseApiUrl(raw), /HTTPS/, raw);
  }
});

test("malformed URLs are refused", () => {
  for (const raw of ["api.example.com", "https://", "https:///path", "ftp://example.com", "https://exa mple.com", "https//example.com"]) {
    assert.throws(() => releaseApiUrl(raw), /HTTPS/, raw);
  }
});

test("a host is required before the port (review HF2 N1)", () => {
  for (const raw of ["https://:8443", "https://:8443/api", "https://@example.com"]) {
    assert.throws(() => releaseApiUrl(raw), /HTTPS/, raw);
  }
});

test("the error quotes the URL as configured (review HF2 N2)", () => {
  assert.throws(() => releaseApiUrl("https://"), /đang là "https:\/\/"/);
});
