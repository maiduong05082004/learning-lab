# Review HF2: bản phát hành mobile chỉ gọi API qua HTTPS

- Reviewer: Antigravity · Ngày: 2026-12-07
- Phạm vi: `mobile/src/api/releaseApiUrl.ts`, `mobile/src/api/client.ts`, `mobile/tests/releaseApiUrl.test.ts`, `docs/reports/HF2.md`.
- Kiểm tra phạm vi sở hữu (`git status --short`, `git diff --stat`): chỉ đụng 3 file trên trong `mobile/` (không đụng `AuthScreen.tsx`, `VaultAndHistoryViews.tsx` hay các màn hình khác).
- Kết luận: **APPROVED** (0 MUST, 0 SHOULD, 2 NIT).

## Bảng kiểm tra đã tự chạy lại

| Hạng mục / Lệnh | Kết quả | Chi tiết / Bằng chứng |
|---|---|---|
| `cd /home/duong/www/learning-lab/mobile && npx tsc --noEmit` | ✅ Pass | Không lỗi TypeScript (`strict`). |
| `cd /home/duong/www/learning-lab/mobile && npm test` | ✅ Pass | `tests 11`, `pass 11`, `fail 0` (`node --experimental-strip-types --no-warnings --test tests/*.test.ts`). |
| `cd /home/duong/www/learning-lab/mobile && npx expo-doctor` | ✅ Pass | `18/18 checks passed. No issues detected!` |
| Edge case `releaseApiUrl()` | ✅ Pass | Đã chạy trực tiếp qua `node`: `undefined`/`""`/`"   "`/`"/"`/`"///"` ném lỗi thiếu `EXPO_PUBLIC_API_URL`; `http://...`, `HTTP://...`, `ftp://...`, `https://`, `not-a-url`, `https:///path`, `https//example.com`, `https://exa mple.com`, `https://api.example.com/foo bar`, `https://?foo=bar`, `https://#hash`, `https://example.com?a=1` đều bị từ chối; `https://...` hợp lệ (có trim khoảng trắng, bỏ trailing `/`, port `:8443`, subpath `/learning`) trả về đúng URL sạch. |
| Không xoá token khi `releaseApiUrl()` ném lỗi | ✅ Pass | `releaseApiUrl()` ném `Error` thường (`mobile/src/api/releaseApiUrl.ts:12,15`). `isAuthError(err)` kiểm tra `err instanceof ApiError && err.status === 401` (`mobile/src/api/client.ts:35-37`). Trong `mobile/App.tsx:99-101`, nhánh `!isAuthError(err)` ném tiếp lỗi ra `catch` ngoài (`App.tsx:103-105`), không gọi `setStoredToken(null)` và không tạo guest mới. |
| Nhánh dev vẫn dùng được `http://` | ✅ Pass | `getApiBaseUrl()` chỉ gọi `releaseApiUrl(BUILD_API_URL)` khi `!canEditApiUrl` (`mobile/src/api/client.ts:62`), còn `canEditApiUrl = __DEV__` (`client.ts:22`). `inferDefaultApiUrl()` và `AsyncStorage` không đổi. |
| Phạm vi sở hữu | ✅ Pass | `git diff --stat` chỉ thay đổi `mobile/src/api/client.ts` (+3 / −7) và thêm `mobile/src/api/releaseApiUrl.ts`, `mobile/tests/releaseApiUrl.test.ts`; không đụng `AuthScreen.tsx` hay `VaultAndHistoryViews.tsx`. |

## MUST

Không có.

## SHOULD

Không có.

## NIT

- **N1. Regex `HTTPS_URL` cho phép chuỗi dạng `https://:8443` (không có hostname trước dấu `:`).**
  - Vị trí: `mobile/src/api/releaseApiUrl.ts:3` (`const HTTPS_URL = /^https:\/\/[^/\s?#]+(\/\S*)?$/i;`).
  - Tái hiện: `releaseApiUrl("https://:8443")` trả về `"https://:8443"` thay vì ném lỗi. Rủi ro thực tế rất thấp vì `EXPO_PUBLIC_API_URL` là biến môi trường cấu hình lúc build EAS, không phải input người dùng.

- **N2. Thông báo lỗi khi input là `"https://"` hiển thị `"https:"` do bị cắt dấu `/` trước khi kiểm tra regex.**
  - Vị trí: `mobile/src/api/releaseApiUrl.ts:10,15`.
  - Tái hiện: `releaseApiUrl("https://")` ném `EXPO_PUBLIC_API_URL phải là địa chỉ HTTPS (https://tên-miền), đang là "https:".` (vẫn từ chối đúng, chỉ là chuỗi hiển thị hơi khác input gốc).
