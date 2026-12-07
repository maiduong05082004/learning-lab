// Scheme, then a host that starts with a name character (not ':' or '@') and holds no slash, space, ? or #,
// then an optional path. Plain regex: React Native's URL polyfill does not implement `protocol`/`host`.
const HTTPS_URL = /^https:\/\/[^/\s?#:@][^/\s?#]*(\/\S*)?$/i;

/**
 * Server URL a release build talks to: the one baked in at build time (EAS profile env), HTTPS only, so
 * passwords and tokens never travel unencrypted even if a profile is misconfigured.
 */
export function releaseApiUrl(raw: string | undefined): string {
  const configured = (raw ?? "").trim();
  const url = configured.replace(/\/+$/, "");
  if (!url) {
    throw new Error("Bản build thiếu EXPO_PUBLIC_API_URL: không biết địa chỉ server.");
  }
  if (!HTTPS_URL.test(url)) {
    throw new Error(`EXPO_PUBLIC_API_URL phải là địa chỉ HTTPS (https://tên-miền), đang là "${configured}".`);
  }
  return url;
}
