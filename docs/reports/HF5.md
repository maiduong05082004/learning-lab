# HF5: Báo lỗi gửi đáp án trên Learn & timeout cho `DELETE /api/auth/me` (Web & Mobile)

- Chủ phase: Antigravity (theo task từ Claude / `AGENTS.md`). Ngày: 2026-12-07.

## Đã làm

1. **Báo lỗi khi gửi câu trả lời thất bại trên Learn (Web & Mobile)**
   - `web/src/pages/LearnPage.tsx` và `mobile/src/screens/LearnScreen.tsx`:
     - Thêm state `submitError` (`string | null`), reset về `null` khi bắt đầu gửi (`sendAnswer`), khi chuyển thẻ (`handleNext`), và khi tải lại hàng đợi (`loadQueue`).
     - Bổ sung nhánh `catch` trong `sendAnswer`: nếu `round === roundRef.current`, đặt `submitError = "Không gửi được, thử lại"`. Không chuyển thẻ, không đặt `lastResult`, không tăng `answers`.
     - Trong `finally` (vẫn giữ nguyên bảo vệ `round === roundRef.current`): `gradeLock.settle(graded)` và `setSubmitting(false)` giải phóng khoá để người học có thể bấm thử lại ngay.
     - Hiển thị thông báo lỗi `'Không gửi được, thử lại'` ngay phía trên `StudyCard` (`role="alert"` trên web, `accessibilityRole="alert"` trên mobile).

2. **Timeout cho `DELETE /api/auth/me` (HF4 N2)**
   - `web/src/api/client.ts` và `mobile/src/api/client.ts`:
     - Bổ sung tuỳ chọn `timeoutMs?: number` cho `request()` dùng `AbortController` + `setTimeout(..., timeoutMs)` (chuyển tiếp `signal` nếu caller có truyền sẵn) và `clearTimeout` trong `finally`.
     - `deleteAccount` gọi `/api/auth/me` (`DELETE`) với `timeoutMs: DELETE_ACCOUNT_TIMEOUT_MS` (`5000` ms), giúp luồng đăng xuất tài khoản khách không bị treo vô hạn khi mạng đứng.

3. **Tests (fail trước khi sửa, pass sau khi sửa)**
   - `web/tests/learnSubmitError.test.ts` & `mobile/tests/learnSubmitError.test.ts`: test trực tiếp `LearnPage.tsx` và `LearnScreen.tsx` khi `submitAnswer` lỗi mạng hoặc HTTP 500 -> hiển thị `'Không gửi được, thử lại'`, giữ nguyên thẻ hiện tại (`lastResult === null`), reset `selectedOpt` ở chế độ trắc nghiệm, giải phóng `submitting` + `gradeLock`, cho phép thử lại thành công (xoá thông báo lỗi), và không hiện lỗi trễ khi đổi chủ đề lúc request cũ đang chạy.
   - `web/tests/deleteAccountTimeout.test.ts` & `mobile/tests/deleteAccountTimeout.test.ts`: test trực tiếp `api.deleteAccount()` và `mobileApi.deleteAccount()` với `AbortController` khi `fetch` treo -> tự abort sau 5000ms, vẫn resolve bình thường khi server trả về trước hạn, và trả đúng `ApiError` khi server trả HTTP 500 trước hạn.

## File đã đụng

| File | Thay đổi |
|---|---|
| `web/src/pages/LearnPage.tsx` | Thêm `submitError`, `catch` đặt `'Không gửi được, thử lại'`, reset khi retry/next/loadQueue, render banner `role="alert"` |
| `mobile/src/screens/LearnScreen.tsx` | Thêm `submitError`, `catch` đặt `'Không gửi được, thử lại'`, reset khi retry/next/loadQueue, render banner `accessibilityRole="alert"` |
| `web/src/api/client.ts` | Thêm `timeoutMs` (`AbortController`) vào `request()` và `DELETE_ACCOUNT_TIMEOUT_MS = 5000` cho `deleteAccount` |
| `mobile/src/api/client.ts` | Thêm `timeoutMs` (`AbortController`) vào `request()` và `DELETE_ACCOUNT_TIMEOUT_MS = 5000` cho `deleteAccount` |
| `web/tests/learnSubmitError.test.ts` | Mới — test lỗi mạng + thử lại trên `LearnPage` |
| `web/tests/deleteAccountTimeout.test.ts` | Mới — test timeout `DELETE /api/auth/me` trên web client |
| `mobile/tests/learnSubmitError.test.ts` | Mới — test lỗi mạng + thử lại trên `LearnScreen` |
| `mobile/tests/deleteAccountTimeout.test.ts` | Mới — test timeout `DELETE /api/auth/me` trên mobile client |
| `docs/reports/HF5.md` | Báo cáo HF5 |

Không sửa file ngoài vùng sở hữu HF5 (`App.tsx`, `Onboarding*`, `backend/app/database.py` không bị chạm tới). Không thêm dependency.

## Bằng chứng Fail trước / Pass sau

### Fail trước khi sửa

- Web (`npm test`):
```text
✖ DELETE /api/auth/me aborts with timeout when network hangs (HF4 N2) (85.196447ms)
  AssertionError [ERR_ASSERTION]: fetch must receive an AbortSignal for DELETE /api/auth/me
✖ LearnPage shows 'Không gửi được, thử lại' on submitAnswer network error, keeps current card, and allows retry (111.480634ms)
  Error: Network error
ℹ tests 13 | ℹ pass 11 | ℹ fail 2
```

- Mobile (`npm test`):
```text
✖ mobile DELETE /api/auth/me aborts with timeout when network hangs (HF4 N2) (105.533488ms)
  AssertionError [ERR_ASSERTION]: fetch must receive an AbortSignal for DELETE /api/auth/me
✖ LearnScreen shows 'Không gửi được, thử lại' on submitAnswer network error, keeps current card, and allows retry (112.523833ms)
  Error: Network error
ℹ tests 37 | ℹ pass 35 | ℹ fail 2
```

### Pass sau khi sửa — Toàn bộ lệnh kiểm tra (`AGENTS.md`)

#### Web: `cd /home/duong/www/learning-lab/web && npx tsc --noEmit -p . && npm test && npm run build`

```text
> learning-lab-web@1.0.0 test
> node --experimental-strip-types --no-warnings --test tests/*.test.ts

✔ DELETE /api/auth/me aborts with timeout when network hangs (HF4 N2) (82.85999ms)
✔ DELETE /api/auth/me resolves normally when server responds before timeout (25.925579ms)
✔ DELETE /api/auth/me surfaces ApiError on 500 without triggering abort (22.657579ms)
✔ a card whose answer came back cannot be graded again until another card is on screen (review P13 M2) (1.744128ms)
✔ a failed answer gives the lock back so that the learner can try again (0.201601ms)
✔ LearnPage shows 'Không gửi được, thử lại' on submitAnswer network error, keeps current card, and allows retry (97.140009ms)
✔ LearnPage quiz mode shows 'Không gửi được, thử lại' on 5xx error, resets selectedOpt, and allows retry (48.527185ms)
✔ LearnPage does not show stale submit error after switching category while submitAnswer is in flight (30.764295ms)
✔ the guide shows only when the API says it is not done (1.987172ms)
✔ an API without P12 sends no `onboarded`: the guide must not lock everyone out (review P12 M1) (0.125906ms)
✔ the guide's sign-in link deletes only a guest that is still in the guide (review P12b S1) (0.134607ms)
✔ Space/Enter on a clicked button drive the card and do not press the button again (review P13 M1) (1.197421ms)
✔ Space/Enter on a button reached with Tab keep pressing that button (0.197153ms)
✔ other keys on a focused button still work as shortcuts, without blocking the browser (0.176938ms)
✔ typing in a field, held-down repeats and modifier combinations are left alone (0.216767ms)
✔ quiz options answer to 1–4 and A–D (0.992257ms)
ℹ tests 16
ℹ suites 0
ℹ pass 16
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 621.602878

> learning-lab-web@1.0.0 build
> tsc -b && vite build

vite v6.4.6 building for production...
transforming (1) src/main.tsxtransforming (4) src/App.tsxtransforming (6) node_modules/react/cjs/react-jsx-runtime.production.jstransforming (12)  commonjsHelpers.jstransforming (38) node_modules/react-dom/client.js✓ 45 modules transformed.
rendering chunks (1)...computing gzip size (0)...computing gzip size (1)...computing gzip size (2)...computing gzip size (3)...dist/index.html                   1.06 kB │ gzip:  0.59 kB
dist/assets/index-Ca1AVUnT.css   29.33 kB │ gzip:  5.76 kB
dist/assets/index-Jo2f2LBf.js   307.82 kB │ gzip: 89.02 kB
✓ built in 1.16s
```

#### Mobile: `cd /home/duong/www/learning-lab/mobile && npx tsc --noEmit && npm test && npx expo-doctor`

```text
> learning-lab-mobile@1.0.0 test
> node --experimental-strip-types --no-warnings --test tests/*.test.ts

✔ profile sub-screens go back to the profile screen (1.542742ms)
✔ other tabs go back to Learn (0.26879ms)
✔ Learn hands the back press to the OS (leave the app) (0.197838ms)
✔ repeated back presses always leave the app within 3 presses (0.369011ms)
✔ mobile DELETE /api/auth/me aborts with timeout when network hangs (HF4 N2) (109.029547ms)
✔ mobile DELETE /api/auth/me resolves normally when server responds before timeout (32.184324ms)
✔ mobile DELETE /api/auth/me surfaces ApiError on 500 without triggering abort (33.5137ms)
✔ a double tap sends one request (1.219434ms)
✔ another button of the same form is ignored while a request is in flight (0.94358ms)
✔ the form works again after a request finishes or fails (0.656731ms)
✔ a card whose answer came back cannot be graded again until another card is on screen (review P13 M2) (1.104783ms)
✔ a failed answer gives the lock back so that the learner can try again (0.206247ms)
✔ LearnScreen shows 'Không gửi được, thử lại' on submitAnswer network error, keeps current card, and allows retry (119.71969ms)
✔ LearnScreen quiz mode shows 'Không gửi được, thử lại' on 5xx error, resets selectedOpt, and allows retry (48.490879ms)
✔ LearnScreen does not show stale submit error after switching category while submitAnswer is in flight (44.371503ms)
✔ the reminder time is the last step (1.976068ms)
✔ the guide shows only when the API says it is not done (0.394145ms)
✔ an API without P12 sends no `onboarded`: the guide must not lock everyone out (review P12 M1) (0.209052ms)
✔ the second tap of a double tap right after a step change is ignored (review P12 S1) (0.235105ms)
✔ Android Back goes to the previous step, and leaves the app from the first (review P12 S2) (0.305526ms)
✔ topics follow library order and two packs of one category give it once (0.298679ms)
✔ the preselected goal is the account's own when it is a choice (0.372678ms)
✔ finishing sends one body: topics only when chosen, reminder time only when on (0.325425ms)
✔ the guide's sign-in link deletes only a guest that is still in the guide (review P12b S1) (0.405013ms)
✔ accepts https URLs and drops trailing slashes (1.390466ms)
✔ a missing URL is a clear build error (0.572885ms)
✔ plain http is refused, so passwords and tokens never travel unencrypted (0.312722ms)
✔ malformed URLs are refused (0.336474ms)
✔ a host is required before the port (review HF2 N1) (0.234487ms)
✔ the error quotes the URL as configured (review HF2 N2) (6.230206ms)
✔ parses valid HH:MM times (2.034058ms)
✔ rejects out-of-range or malformed times (0.266347ms)
✔ reminder body mentions the due count only when there are due cards (4.599839ms)
✔ the summary counts answers, XP and lists each wrong card once in order (1.909204ms)
✔ an empty session does not divide by zero (0.215223ms)
✔ durations read naturally in Vietnamese (0.175798ms)
✔ the headline follows accuracy (0.246425ms)
✔ goal progress caps at 100% and reports what is left (0.260956ms)
✔ getSignOutPromptConfig warns guest accounts with keep-progress option and server deletion notice (0.838332ms)
✔ getSignOutPromptConfig asks simple confirmation for registered accounts (0.238395ms)
ℹ tests 40
ℹ suites 0
ℹ pass 40
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 715.571813

18/18 checks passed. No issues detected!
```

## Tiêu chí

- ✅ Learn web + mobile hiển thị `'Không gửi được, thử lại'` khi `submitAnswer` lỗi, không chuyển thẻ, giải phóng `submitting` + `gradeLock` trong `finally` và cho phép thử lại.
- ✅ `DELETE /api/auth/me` trên web + mobile có `AbortController` timeout (`5000` ms).
- ✅ Test fail trước khi sửa, pass sau khi sửa ở cả `web/tests/` và `mobile/tests/`.
- ✅ `web`: `tsc --noEmit -p .`, `npm test` (16/16), `npm run build` đều xanh.
- ✅ `mobile`: `tsc --noEmit`, `npm test` (40/40), `npx expo-doctor` (18/18) đều xanh.

## Fix round 1

### Đã sửa (theo `docs/reviews/HF5.md`)

1. **S1 (`web/src/pages/LearnPage.tsx`, `mobile/src/screens/LearnScreen.tsx`)**
   - Phân biệt lỗi trong `sendAnswer` `catch`:
     - `err instanceof ApiError && err.status === 401`: hiển thị `"Phiên đăng nhập đã hết hạn, hãy tải lại trang"`, không cho bấm sang câu tiếp.
     - `err instanceof ApiError && err.status >= 400 && err.status < 500` (404, 422, ...): hiển thị `err.message` tiếng Việt từ server và hiện nút `"Sang câu tiếp"` gọi `handleNext` để người học không bị kẹt ở thẻ.
     - Lỗi mạng (`status === 0`), timeout, và `5xx`: giữ nguyên `"Không gửi được, thử lại"`.
   - Trong `handleNext`, xoá `submitError`/`canSkipCard` và cập nhật `finishedAt` khi bỏ qua thẻ cuối (`lastResult === null`) để tổng kết phiên học không bị `finishedAt` cũ.
   - Thêm test `401`, `404` (bấm `"Sang câu tiếp"`), và bỏ qua thẻ cuối khi `404` trong `web/tests/learnSubmitError.test.ts` và `mobile/tests/learnSubmitError.test.ts`.

2. **S2 (`web/src/api/client.ts`, `mobile/src/api/client.ts`)**
   - Bọc `fetch` trong `request()` để chuyển:
     - `AbortError` (do timeout hoặc không phải caller abort) / `TimeoutError` -> `ApiError("Máy chủ phản hồi quá lâu, vui lòng thử lại.", 0)`
     - Lỗi mạng (`TypeError` / lỗi `network`/`fetch`) -> `ApiError("Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.", 0)`
   - Cập nhật assertion timeout và thêm test lỗi mạng trong `web/tests/deleteAccountTimeout.test.ts` và `mobile/tests/deleteAccountTimeout.test.ts`.

### Kiểm tra sau Fix round 1

- Web (`cd /home/duong/www/learning-lab/web && npx tsc --noEmit -p . && npm test && npm run build`):

```text
> learning-lab-web@1.0.0 test
> node --experimental-strip-types --no-warnings --test tests/*.test.ts

✔ DELETE /api/auth/me aborts with timeout when network hangs (HF4 N2) (144.602999ms)
✔ DELETE /api/auth/me resolves normally when server responds before timeout (35.492176ms)
✔ DELETE /api/auth/me surfaces ApiError on 500 without triggering abort (28.632829ms)
✔ web request() converts network TypeError into Vietnamese ApiError (S2) (27.926265ms)
✔ a card whose answer came back cannot be graded again until another card is on screen (review P13 M2) (2.094247ms)
✔ a failed answer gives the lock back so that the learner can try again (0.214381ms)
✔ LearnPage shows 'Không gửi được, thử lại' on submitAnswer network error, keeps current card, and allows retry (129.214611ms)
✔ LearnPage quiz mode shows 'Không gửi được, thử lại' on 5xx error, resets selectedOpt, and allows retry (68.428017ms)
✔ LearnPage does not show stale submit error after switching category while submitAnswer is in flight (37.261313ms)
✔ LearnPage shows session expired message on 401 without retry prompt (30.025041ms)
✔ LearnPage shows server message on 404 and lets learner skip to next card (22.554369ms)
✔ LearnPage skipping the last card on 404 finishes session with non-negative duration (23.972913ms)
✔ the guide shows only when the API says it is not done (1.820932ms)
✔ an API without P12 sends no `onboarded`: the guide must not lock everyone out (review P12 M1) (0.130623ms)
✔ the guide's sign-in link deletes only a guest that is still in the guide (review P12b S1) (0.147997ms)
✔ Space/Enter on a clicked button drive the card and do not press the button again (review P13 M1) (0.832979ms)
✔ Space/Enter on a button reached with Tab keep pressing that button (0.222164ms)
✔ other keys on a focused button still work as shortcuts, without blocking the browser (0.223866ms)
✔ typing in a field, held-down repeats and modifier combinations are left alone (0.240672ms)
✔ quiz options answer to 1–4 and A–D (0.755501ms)
ℹ tests 20
ℹ suites 0
ℹ pass 20
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 789.054242

> learning-lab-web@1.0.0 build
> tsc -b && vite build

vite v6.4.6 building for production...
transforming (1) src/main.tsxtransforming (4) src/App.tsxtransforming (6) node_modules/react/cjs/react-jsx-runtime.production.jstransforming (9) node_modules/react/index.jstransforming (38) node_modules/react-dom/client.js✓ 45 modules transformed.
rendering chunks (1)...computing gzip size (0)...computing gzip size (1)...computing gzip size (2)...computing gzip size (3)...dist/index.html                   1.06 kB │ gzip:  0.59 kB
dist/assets/index-Bt8Ceuxg.css   29.49 kB │ gzip:  5.79 kB
dist/assets/index-CV43sSld.js   308.91 kB │ gzip: 89.42 kB
✓ built in 1.27s
```

- Mobile (`cd /home/duong/www/learning-lab/mobile && npx tsc --noEmit && npm test && npx expo-doctor`):

```text
✔ mobile DELETE /api/auth/me aborts with timeout when network hangs (HF4 N2) (126.535152ms)
✔ mobile DELETE /api/auth/me resolves normally when server responds before timeout (39.899308ms)
✔ mobile DELETE /api/auth/me surfaces ApiError on 500 without triggering abort (27.259365ms)
✔ mobile request() converts network TypeError into Vietnamese ApiError (S2) (29.110103ms)
...
✔ LearnScreen shows 'Không gửi được, thử lại' on submitAnswer network error, keeps current card, and allows retry (129.060921ms)
✔ LearnScreen quiz mode shows 'Không gửi được, thử lại' on 5xx error, resets selectedOpt, and allows retry (65.958614ms)
✔ LearnScreen does not show stale submit error after switching category while submitAnswer is in flight (48.465401ms)
✔ LearnScreen shows session expired message on 401 without retry prompt (27.378143ms)
✔ LearnScreen shows server message on 404 and lets learner skip to next card (26.426563ms)
✔ LearnScreen skipping the last card on 404 finishes session with non-negative duration (32.435738ms)
...
ℹ tests 44
ℹ suites 0
ℹ pass 44
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 919.831591

18/18 checks passed. No issues detected!
```
