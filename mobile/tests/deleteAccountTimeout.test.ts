import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";

const require = createRequire(import.meta.url);

function loadMobileApiClient(mockFetch: typeof fetch) {
  const filePath = path.resolve(import.meta.dirname, "../src/api/client.ts");
  const source = fs.readFileSync(filePath, "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
  });

  const mocks: Record<string, unknown> = {
    "@react-native-async-storage/async-storage": {
      __esModule: true,
      default: { getItem: async () => null, setItem: async () => undefined },
    },
    "expo-constants": { __esModule: true, default: { expoConfig: {} } },
    "react-native": { Platform: { OS: "android" } },
    "./releaseApiUrl": { releaseApiUrl: (u: string) => u },
    "./tokenStorage": { readToken: async () => "tok", writeToken: async () => undefined },
  };

  const mod = { exports: {} as Record<string, unknown> };
  const customRequire = (id: string) => {
    if (id in mocks) return mocks[id];
    return require(id);
  };
  const context = {
    module: mod,
    exports: mod.exports,
    require: customRequire,
    process: { env: {} },
    __DEV__: true,
    fetch: mockFetch,
    Headers,
    AbortController,
    URLSearchParams,
    setTimeout,
    clearTimeout,
  };
  vm.runInNewContext(outputText, context, { filename: filePath });
  return mod.exports as {
    ApiError: new (message: string, status: number) => Error & { status: number };
    isAuthError: (err: unknown) => boolean;
    mobileApi: {
      deleteAccount: (password?: string) => Promise<{ deleted: boolean }>;
      getMe: () => Promise<unknown>;
    };
  };
}

test("mobile DELETE /api/auth/me aborts with timeout when network hangs (HF4 N2)", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  let capturedSignal: AbortSignal | undefined;

  const mockFetch = ((_url: string, init?: RequestInit) => {
    capturedSignal = init?.signal ?? undefined;
    return new Promise((_resolve, reject) => {
      capturedSignal?.addEventListener("abort", () => {
        const err = new Error("The operation was aborted");
        err.name = "AbortError";
        reject(err);
      });
    });
  }) as unknown as typeof fetch;

  const { mobileApi, ApiError, isAuthError } = loadMobileApiClient(mockFetch);
  const pending = mobileApi.deleteAccount();

  // Wait for Promise.all([getApiBaseUrl(), getStoredToken()]) inside request()
  await new Promise((r) => setImmediate(r));
  assert.ok(capturedSignal, "fetch must receive an AbortSignal for DELETE /api/auth/me");
  assert.equal(capturedSignal.aborted, false);

  t.mock.timers.tick(5000);

  await assert.rejects(pending, (err: unknown) => {
    assert.ok(err instanceof ApiError);
    assert.equal(err.status, 0);
    assert.equal(err.message, "Máy chủ phản hồi quá lâu, vui lòng thử lại.");
    assert.equal(isAuthError(err), false);
    return true;
  });
  assert.equal(capturedSignal.aborted, true);
});

test("mobile DELETE /api/auth/me resolves normally when server responds before timeout", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });

  const mockFetch = (async () =>
    new Response(JSON.stringify({ deleted: true }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    })) as unknown as typeof fetch;

  const { mobileApi } = loadMobileApiClient(mockFetch);
  const res = await mobileApi.deleteAccount();
  assert.deepEqual(res, { deleted: true });
});

test("mobile DELETE /api/auth/me surfaces ApiError on 500 without triggering abort", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  let capturedSignal: AbortSignal | undefined;

  const mockFetch = ((_url: string, init?: RequestInit) => {
    capturedSignal = init?.signal ?? undefined;
    return Promise.resolve(
      new Response(JSON.stringify({ detail: "Server error" }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      })
    );
  }) as unknown as typeof fetch;

  const { mobileApi } = loadMobileApiClient(mockFetch);
  await assert.rejects(mobileApi.deleteAccount(), (err: Error & { status?: number }) => err.status === 500);
  t.mock.timers.tick(5000);
  assert.equal(capturedSignal?.aborted, false);
});

test("mobile request() converts network TypeError into Vietnamese ApiError (S2)", async () => {
  const mockFetch = (async () => {
    throw new TypeError("Network request failed");
  }) as unknown as typeof fetch;

  const { mobileApi, ApiError, isAuthError } = loadMobileApiClient(mockFetch);
  await assert.rejects(mobileApi.getMe(), (err: unknown) => {
    assert.ok(err instanceof ApiError);
    assert.equal(err.status, 0);
    assert.equal(err.message, "Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.");
    assert.equal(isAuthError(err), false);
    return true;
  });
});
