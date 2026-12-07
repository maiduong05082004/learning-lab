# HF4: Đăng xuất thật & cảnh báo mất tiến độ tài khoản khách (Web & Mobile)

- Chủ phase: Antigravity (theo task từ Claude / `AGENTS.md`). Ngày: 2026-12-07.
- Lỗi trước khi sửa: nút **"Đăng xuất / Đổi tài khoản"** trên `ProfileScreen` (mobile) và `ProfilePage` (web) chỉ đổi `subView` / `profileSubView` sang `"auth"` mà **không** xoá token, **không** huỷ nhắc ôn tập cục bộ, **không** hỏi xác nhận/cảnh báo khi dùng tài khoản khách. Bấm "Quay lại" hoặc tắt mở lại app vẫn giữ nguyên phiên cũ.

## Đã làm

1. **Hàm thuần quyết định luồng đăng xuất (`mobile/src/auth/signOutPrompt.ts`)**:
   - `isGuestEmail(email)`: nhận diện email khách dạng `guest-*@guest.learninglab.local` (case-insensitive, trim whitespace).
   - `getSignOutPromptConfig(email, isGuestFlag?)`:
     - Tài khoản khách (`isGuestEmail(email) || isGuestFlag`): trả về cảnh báo `"Tài khoản khách chưa lưu, đăng xuất sẽ mất tiến độ"` kèm nhãn `"Tạo tài khoản để giữ"`, `"Vẫn đăng xuất"`, `"Huỷ"`.
     - Tài khoản thật: trả về hộp xác nhận `"Đăng xuất / Đổi tài khoản?"` kèm nhãn `"Đăng xuất"`, `"Huỷ"`.
   - Web (`web/src/pages/ProfilePage.tsx`) dùng logic tương đương cho modal xác nhận/cảnh báo.

2. **Mobile (`mobile/App.tsx`, `mobile/src/screens/ProfileScreen.tsx`, `mobile/src/screens/UpgradeGuestCard.tsx`)**:
   - `mobile/App.tsx`: hợp nhất thành `handleSignOut` (dùng cho cả `ProfileScreen.onLogout` và `SettingsScreen.onAccountDeleted`): gọi `await setStoredToken(null)`, huỷ nhắc ôn tập cục bộ `syncDailyReminder({ enabled: false, time: "", dueCount: 0 }, false)`, reset `user = null`, `dueCount = 0`, `activeTab = "learn"`, `subView = "main"`, `signedOut = true` để đưa về `AuthScreen` toàn màn hình (không thanh tab). Trong `signedOut`, `onAuthenticated` await `setStoredToken(token)` trước khi `refreshProfile()`.
   - `mobile/src/screens/ProfileScreen.tsx`: bấm **"Đăng xuất / Đổi tài khoản"** mở `Modal` xác nhận theo `getSignOutPromptConfig`. Với khách, **"Tạo tài khoản để giữ"** đóng modal, tăng `upgradeOpenSignal` để mở sẵn form `UpgradeGuestCard`, và `scrollTo` lên vị trí thẻ; **"Vẫn đăng xuất"** gọi `onLogout()`.
   - `mobile/src/screens/UpgradeGuestCard.tsx`: thêm prop tuỳ chọn `openSignal?: number` để mở form từ bên ngoài khi được kích hoạt (bảo toàn tương thích ngược).

3. **Web (`web/src/App.tsx`, `web/src/pages/ProfilePage.tsx`, `web/src/components/UpgradeGuestCard.tsx`)**:
   - `web/src/App.tsx`: đổi `accountDeleted` thành `signedOut`, đưa nhánh `if (signedOut)` lên trước `if (bootError || !user)` (tránh rơi vào màn lỗi kết nối khi `user` bị reset về `null`). Tạo `handleSignOut` gọi `setStoredToken(null)`, reset `user = null`, `dueCount = 0`, `activeTab = "learn"`, `profileSubView = "main"`, `setSignedOut(true)` — dùng chung cho cả `ProfilePage.onLogout` và `SettingsView.onDeleted`.
   - `web/src/pages/ProfilePage.tsx`: bấm **"Đăng xuất / Đổi tài khoản"** mở dialog xác nhận/cảnh báo (`role="dialog"`). Với khách, **"Tạo tài khoản để giữ"** đóng dialog, mở sẵn form `UpgradeGuestCard` qua `openSignal`, và `scrollIntoView` tới thẻ; **"Vẫn đăng xuất"** gọi `onLogout()`.
   - `web/src/components/UpgradeGuestCard.tsx`: thêm prop tuỳ chọn `openSignal?: number`.

4. **Checklist QA (`docs/QA_CHECKLIST.md`)**:
   - Cập nhật mục `1.6`, `1.7` (bỏ nhãn "lỗ hổng đã biết", mô tả đủ bước xác nhận / cảnh báo khách / mở `UpgradeGuestCard` / đăng xuất thật) và `1.9`.

## File đã đụng

| File | Thay đổi |
|---|---|
| `mobile/src/auth/signOutPrompt.ts` | mới (41 dòng) — hàm thuần `isGuestEmail`, `getSignOutPromptConfig` |
| `mobile/tests/signOutPrompt.test.ts` | mới (43 dòng) — 5 unit test cho helper đăng xuất |
| `mobile/App.tsx` | `handleSignOut` (xoá token, huỷ nhắc, reset state, về `AuthScreen` toàn màn hình) |
| `mobile/src/screens/ProfileScreen.tsx` | `Modal` xác nhận/cảnh báo đăng xuất + cuộn/mở `UpgradeGuestCard` |
| `mobile/src/screens/UpgradeGuestCard.tsx` | thêm prop tuỳ chọn `openSignal?: number` (+13/-2 dòng) |
| `web/src/App.tsx` | `handleSignOut`, chuyển `if (signedOut)` trước `if (bootError || !user)` |
| `web/src/pages/ProfilePage.tsx` | dialog xác nhận/cảnh báo đăng xuất + cuộn/mở `UpgradeGuestCard` |
| `web/src/components/UpgradeGuestCard.tsx` | thêm prop tuỳ chọn `openSignal?: number` (+12/-2 dòng) |
| `docs/QA_CHECKLIST.md` | cập nhật mục `1.6`, `1.7`, `1.9` khớp luồng & nhãn HF4 |
| `docs/reports/HF4.md` | báo cáo kết quả HF4 |

*Lưu ý phạm vi:* ngoài các file nêu trong vùng sở hữu HF4, có thêm chỉnh sửa nhỏ (prop tuỳ chọn `openSignal`) ở `mobile/src/screens/UpgradeGuestCard.tsx` và `web/src/components/UpgradeGuestCard.tsx` vì form nâng cấp đang dùng state nội bộ `open` nên cần prop này để nút **"Tạo tài khoản để giữ"** mở sẵn form khi đang thu gọn. Không đụng `backend/` hay `deploy/`. Không thêm dependency.

## Lệnh kiểm tra (output thật)

### Web: `cd /home/duong/www/learning-lab/web && npx tsc --noEmit -p . && npm run build`

```text
> learning-lab-web@1.0.0 build
> tsc -b && vite build

vite v6.4.6 building for production...
transforming (1) src/main.tsxtransforming (4) src/App.tsxtransforming (6) node_modules/react/cjs/react.production.jstransforming (19) src/pages/AnalyzePage.tsx✓ 37 modules transformed.
rendering chunks (1)...computing gzip size (0)...computing gzip size (1)...computing gzip size (2)...computing gzip size (3)...dist/index.html                   1.06 kB │ gzip:  0.59 kB
dist/assets/index-BfQflXa-.css   28.00 kB │ gzip:  5.51 kB
dist/assets/index-Zdaq-Tr9.js   286.51 kB │ gzip: 83.86 kB
✓ built in 1.03s
```

### Mobile: `cd /home/duong/www/learning-lab/mobile && npx tsc --noEmit && npm test && npx expo-doctor`

```text
> learning-lab-mobile@1.0.0 test
> node --experimental-strip-types --no-warnings --test tests/*.test.ts

✔ profile sub-screens go back to the profile screen (1.031703ms)
✔ other tabs go back to Learn (0.164959ms)
✔ Learn hands the back press to the OS (leave the app) (0.125383ms)
✔ repeated back presses always leave the app within 3 presses (0.229664ms)
✔ a double tap sends one request (0.698456ms)
✔ another button of the same form is ignored while a request is in flight (0.548681ms)
✔ the form works again after a request finishes or fails (0.390436ms)
✔ accepts https URLs and drops trailing slashes (1.323044ms)
✔ a missing URL is a clear build error (0.616366ms)
✔ plain http is refused, so passwords and tokens never travel unencrypted (0.336731ms)
✔ malformed URLs are refused (0.317376ms)
✔ a host is required before the port (review HF2 N1) (0.25965ms)
✔ the error quotes the URL as configured (review HF2 N2) (0.168881ms)
✔ parses valid HH:MM times (1.860929ms)
✔ rejects out-of-range or malformed times (0.232836ms)
✔ reminder body mentions the due count only when there are due cards (0.380569ms)
✔ isGuestEmail matches anonymous guest emails (0.883533ms)
✔ isGuestEmail rejects registered and malformed emails (0.113683ms)
✔ getSignOutPromptConfig warns guest accounts with keep-progress option (0.807839ms)
✔ getSignOutPromptConfig asks simple confirmation for registered accounts (0.169013ms)
✔ getSignOutPromptConfig respects explicit isGuestFlag fallback (0.159129ms)
ℹ tests 21
ℹ suites 0
ℹ pass 21
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 118.548374
18/18 checks passed. No issues detected!
```

## Tiêu chí

| Tiêu chí | Kết quả | Bằng chứng |
|---|---|---|
| Hàm thuần + unit test phân biệt tài khoản thật / khách | ✅ | `mobile/tests/signOutPrompt.test.ts` (5/5 pass, tổng 21/21 pass) |
| TypeScript & build web | ✅ | `npx tsc --noEmit -p . && npm run build` pass |
| TypeScript & Expo Doctor mobile | ✅ | `npx tsc --noEmit` & `npx expo-doctor` (18/18 checks) pass |
| Checklist QA mục 1.6 / 1.7 khớp luồng mới | ✅ | `docs/QA_CHECKLIST.md` |
| Kiểm thử giao diện runtime (E2E trình duyệt / máy thật Android & iOS) | ❌ chưa chạy | Chưa chạy browser E2E / emulator cho modal, cuộn tới `UpgradeGuestCard` và huỷ `syncDailyReminder` |

## Fix round 1

Xử lý toàn bộ phản hồi trong `docs/reviews/HF4.md` (`S1`, `S2`, `N1`):

1. **S1 — Xoá code chết nhánh `"auth"` & prop `upgradeGuest`**:
   - Xoá giá trị `"auth"` khỏi `ProfileSubView` ở `web/src/types/index.ts` và `mobile/src/types/index.ts`, cùng phần tử `"auth"` trong `mobile/tests/backNavigation.test.ts` (đã kiểm `mobile/src/navigation/backNavigation.ts`).
   - Xoá nhánh `{profileSubView === "auth" && ...}` ở `web/src/App.tsx` và `{subView === "auth" && ...}` ở `mobile/App.tsx`.
   - Xoá prop `upgradeGuest` (và `onCancel` không còn nơi gọi) cùng dòng gợi ý đi kèm ở `AuthView` (`web/src/pages/VaultAndHistoryViews.tsx`) và `AuthScreen` (`mobile/src/screens/AuthScreen.tsx`).

2. **S2 — Xoá tài khoản khách trên server khi chọn "Vẫn đăng xuất"**:
   - `web/src/App.tsx` và `mobile/App.tsx`: `handleSignOut(deleteGuestOnServer = false)` — khi đăng xuất từ `ProfilePage` / `ProfileScreen` với `user.is_guest === true`, gọi best-effort `await api.deleteAccount()` / `await mobileApi.deleteAccount()` (`DELETE /api/auth/me`) trong `try/catch` trước khi xoá token cục bộ (lỗi mạng không chặn đăng xuất cục bộ; khi gọi từ `SettingsView.onDeleted` / `SettingsScreen.onAccountDeleted` truyền `false` để không gọi lặp).
   - Cập nhật thông báo cảnh báo khách ở `mobile/src/auth/signOutPrompt.ts` và `web/src/pages/ProfilePage.tsx`: thêm câu `"Tài khoản khách sẽ bị xoá khỏi máy chủ."`.

3. **N1 — Dùng `user.is_guest` làm nguồn sự thật duy nhất**:
   - Xoá `GUEST_EMAIL_RE` và `isGuestEmail` ở `mobile/src/auth/signOutPrompt.ts` và `web/src/pages/ProfilePage.tsx`.
   - `getSignOutPromptConfig(isGuest: boolean)` chỉ nhận `user.is_guest`; cập nhật `ProfileScreen.tsx`, `ProfilePage.tsx` và `mobile/tests/signOutPrompt.test.ts`.

### Lệnh kiểm tra sau Fix round 1 (output thật)

#### Web: `cd /home/duong/www/learning-lab/web && npx tsc --noEmit -p . && npm run build`

```text
> learning-lab-web@1.0.0 build
> tsc -b && vite build

vite v6.4.6 building for production...
transforming (1) src/main.tsxtransforming (4) src/App.tsxtransforming (6) node_modules/react/cjs/react-jsx-runtime.production.jstransforming (9) node_modules/react/index.js✓ 37 modules transformed.
rendering chunks (1)...computing gzip size (0)...computing gzip size (1)...computing gzip size (2)...computing gzip size (3)...dist/index.html                   1.06 kB │ gzip:  0.59 kB
dist/assets/index-BfQflXa-.css   28.00 kB │ gzip:  5.51 kB
dist/assets/index-CActmA2w.js   286.03 kB │ gzip: 83.71 kB
✓ built in 1.10s
```

#### Mobile: `cd /home/duong/www/learning-lab/mobile && npx tsc --noEmit && npm test && npx expo-doctor`

```text
> learning-lab-mobile@1.0.0 test
> node --experimental-strip-types --no-warnings --test tests/*.test.ts

✔ profile sub-screens go back to the profile screen (1.166119ms)
✔ other tabs go back to Learn (0.17835ms)
✔ Learn hands the back press to the OS (leave the app) (0.136928ms)
✔ repeated back presses always leave the app within 3 presses (0.244312ms)
✔ a double tap sends one request (0.787047ms)
✔ another button of the same form is ignored while a request is in flight (0.597004ms)
✔ the form works again after a request finishes or fails (0.43584ms)
✔ accepts https URLs and drops trailing slashes (0.900807ms)
✔ a missing URL is a clear build error (0.381619ms)
✔ plain http is refused, so passwords and tokens never travel unencrypted (0.196018ms)
✔ malformed URLs are refused (0.205496ms)
✔ a host is required before the port (review HF2 N1) (0.188172ms)
✔ the error quotes the URL as configured (review HF2 N2) (0.11147ms)
✔ parses valid HH:MM times (1.852562ms)
✔ rejects out-of-range or malformed times (0.228204ms)
✔ reminder body mentions the due count only when there are due cards (0.395294ms)
✔ getSignOutPromptConfig warns guest accounts with keep-progress option and server deletion notice (1.113344ms)
✔ getSignOutPromptConfig asks simple confirmation for registered accounts (0.192079ms)
ℹ tests 18
ℹ suites 0
ℹ pass 18
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 120.823047
18/18 checks passed. No issues detected!
```
