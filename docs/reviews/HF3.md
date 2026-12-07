# Review HF3: chống bấm đúp ở màn đăng nhập / đăng ký (Web & Mobile)

- Reviewer: Antigravity · Ngày: 2026-12-07
- Phạm vi: `mobile/src/hooks/exclusive.ts`, `mobile/tests/exclusive.test.ts`, `mobile/src/screens/AuthScreen.tsx`, `web/src/pages/VaultAndHistoryViews.tsx` (chỉ phần `AuthView`), `docs/reports/HF3.md`.
- Kiểm tra phạm vi sở hữu (`git status --short`, `git diff`): trong `web/` và `mobile/` phần HF3 chỉ sửa `AuthScreen.tsx`, `VaultAndHistoryViews.tsx` (chỉ `AuthView` + import `useRef`) và thêm `mobile/src/hooks/exclusive.ts`, `mobile/tests/exclusive.test.ts`. Không sửa code ngoài phạm vi HF3.
- Kết luận: **APPROVED** (0 MUST, 0 SHOULD, 2 NIT).

## Bảng kiểm tra đã tự chạy lại

| Hạng mục / Lệnh | Kết quả | Chi tiết / Bằng chứng |
|---|---|---|
| `cd /home/duong/www/learning-lab/web && npx tsc --noEmit -p . && npm run build` | ✅ Pass | Không lỗi TypeScript; Vite build xong trong `1.25s` (`dist/assets/index-CTrJ2bT7.js 283.52 kB`). |
| `cd /home/duong/www/learning-lab/mobile && npx tsc --noEmit` | ✅ Pass | Không lỗi TypeScript (`strict`). |
| `cd /home/duong/www/learning-lab/mobile && node --experimental-strip-types --no-warnings --test tests/exclusive.test.ts` | ✅ Pass | `tests 3`, `pass 3`, `fail 0` (cả 3 test HF3 đều xanh). |
| `cd /home/duong/www/learning-lab/mobile && npm test` | ⚠️ 14/16 Pass (2 fail thuộc HF2) | `tests 16`, `pass 14`, `fail 2`. 14/14 test không thuộc N1/N2 đều pass; 2 test fail nằm ở `mobile/tests/releaseApiUrl.test.ts:30,36` (`review HF2 N1`, `review HF2 N2`), ngoài phạm vi HF3. |
| `cd /home/duong/www/learning-lab/mobile && npx expo-doctor` | ✅ Pass | `18/18 checks passed. No issues detected!` (chạy riêng do `npm test` thoát mã 1 vì 2 test HF2 trên). |
| Logic `runExclusive` & khoá đồng bộ | ✅ Pass | `mobile/src/hooks/exclusive.ts:11-20` kiểm tra và đặt `lock.current = true` đồng bộ trước `await action()`, nên hai lần bấm trong cùng frame không thể cùng vượt qua. `AuthView` (`web/src/pages/VaultAndHistoryViews.tsx:504-514`) dùng `busyRef.current` tương tự. |
| Xử lý lỗi & `finally` mở khoá (mạng / 401 / 409) | ✅ Pass | `runExclusive` (`exclusive.ts:14-19`), `AuthScreen` (`AuthScreen.tsx:33-41`), `AuthView` (`VaultAndHistoryViews.tsx:504-514`) đều đặt `lock.current = false` / `busyRef.current = false` / `setBusy(false)` trong `finally`. Lỗi từ API được bắt ở `catch` để hiện `setError(...)`, nút được mở lại ngay để người dùng sửa và bấm lại. |
| Phạm vi sở hữu HF3 | ✅ Pass | `git diff mobile/src/screens/AuthScreen.tsx web/src/pages/VaultAndHistoryViews.tsx` chỉ thay đổi `AuthScreen` và `AuthView` (+ `useRef`). Không đụng `backend/` hay màn hình khác. |

## MUST

Không có.

## SHOULD

Không có.

## NIT

- **N1. Nút chuyển chế độ Đăng nhập / Đăng ký không bị `disabled={busy}` khi request đang chạy.**
  - Vị trí: `mobile/src/screens/AuthScreen.tsx:134` và `web/src/pages/VaultAndHistoryViews.tsx:614-620`.
  - Chi tiết: Trong lúc đang gửi request (mạng chậm), người dùng vẫn có thể bấm `"Chưa có tài khoản? Đăng ký"` / `"Đã có tài khoản? Đăng nhập"` để đổi tiêu đề/ô nhập liệu của form khi request cũ chưa xong. Có thể thêm `disabled={busy}` để trạng thái UI nhất quán hơn.

- **N2. Nút "Dùng thử không cần đăng ký" giữ nguyên nhãn khi `busy === true`, trong khi nút chính đổi thành `"Đang xử lý..."`.**
  - Vị trí: `mobile/src/screens/AuthScreen.tsx:129-131` và `web/src/pages/VaultAndHistoryViews.tsx:612`.
  - Chi tiết: Không phải lỗi vì nút đã `disabled={busy}` và mờ đi (`opacity 0.6`), nhưng đồng bộ thêm trạng thái chờ hoặc giữ nguyên như hiện tại đều chấp nhận được.
