# HF3: chống bấm đúp ở màn đăng nhập / đăng ký (NIT của P9)

- Chủ phase: Claude, nhận lại từ DeepSeek (watcher của DeepSeek chỉ có `write_file` ghi đè cả file với `max_tokens` 1500, không ghi nổi file 613 dòng). Reviewer: Antigravity. Ngày: 2026-12-07.
- Lỗi: ở `AuthScreen` (mobile) và `AuthView` (web), nút không bị khoá trong lúc đang gọi API.
  - Bấm đúp "Dùng thử không cần đăng ký" tạo **hai** tài khoản khách, một cái bị bỏ rơi.
  - Bấm đúp "Đăng ký" thì request thứ hai trả 409 "Email đã được đăng ký" ngay sau khi request đầu đã thành công.

## Đã làm

- Mỗi form có một khoá: ref (`useRef`) để chặn, cộng state `busy` để hiển thị. Không dùng mỗi state vì hai lần bấm trong cùng một frame đều đọc giá trị state cũ.
- Khoá dùng chung cho cả nút Đăng nhập/Đăng ký lẫn nút "Dùng thử", nên trong lúc một request đang chạy, bấm nút kia cũng bị bỏ qua.
- Trong lúc chờ: hai nút có `disabled` và mờ đi (`opacity 0.6`), nút chính hiện "Đang xử lý...".
- Khoá luôn được mở lại trong `finally`. Request lỗi thì người dùng sửa thông tin rồi bấm lại được.
- Mobile dùng helper thuần `runExclusive(lock, action)` trong `mobile/src/hooks/exclusive.ts` để test được bằng `node:test`. Web viết cùng logic ngay trong `AuthView`, vì web chưa có bộ chạy test.

## File đã đụng

| File | Thay đổi |
|---|---|
| `mobile/src/hooks/exclusive.ts` | mới, 20 dòng |
| `mobile/tests/exclusive.test.ts` | mới, 3 test |
| `mobile/src/screens/AuthScreen.tsx` | khoá + `disabled` + "Đang xử lý..." |
| `web/src/pages/VaultAndHistoryViews.tsx` | chỉ phần `AuthView` (+ `useRef` trong import) |

Không thêm dependency.

## Tái hiện: fail trước, pass sau

**Web, chạy thật bằng Chrome headless qua CDP** (script để ở scratchpad, không commit). Script mở `http://localhost:5173`, vào Profile → "Đăng xuất / Đổi tài khoản", bọc `window.fetch` để đếm request `/api/auth/guest`, rồi gọi `click()` hai lần liên tiếp trên nút "Dùng thử không cần đăng ký".

```
Trước khi sửa: {"guestCalls":2,"disabledInFlight":false}
Sau khi sửa:   {"guestCalls":1,"disabledInFlight":true}
```

Đã xoá 7 tài khoản khách mà hai lần chạy thử tạo trong DB dev: `id > 19`, email khách, `created_at` sau mốc bắt đầu test. Sau khi xoá, không còn câu hỏi mồ côi.

**Mobile, `node:test`.** Trước khi có helper, test fail vì `ERR_MODULE_NOT_FOUND` (logic cũ viết thẳng trong component nên không test được). Sau khi thêm helper, 3/3 pass:
- bấm đúp chỉ gửi một request;
- nút thứ hai của cùng form bị bỏ qua khi đang có request;
- request lỗi thì khoá được mở lại.

## Lệnh kiểm tra

```
$ cd mobile && npx tsc --noEmit     → không lỗi
$ npm test                          → # pass 14 / # fail 0
$ cd web && npx tsc --noEmit -p .   → không lỗi
$ npm run build                     → ✓ built (index-CTrJ2bT7.js 283.52 kB)
```

Backend không đổi trong phase này.

## Tiêu chí

| Tiêu chí | Kết quả | Bằng chứng |
|---|---|---|
| Web: bấm đúp "Dùng thử" chỉ tạo 1 khách | ✅ | CDP: 2 → 1 |
| Web: nút khoá trong lúc chờ | ✅ | CDP: `disabledInFlight: true` |
| Mobile: khoá dùng chung cho các nút của form, mở lại sau lỗi | ✅ | `tests/exclusive.test.ts` 3/3 |
| Mobile: chạy trên máy thật | ❌ chưa chạy | không có thiết bị/emulator. Đã thêm dòng 1.9 vào `docs/QA_CHECKLIST.md` |

## Còn lại

- `UpgradeGuestCard` (web và mobile) đang chặn bằng `if (saving) return` dựa trên state. Cách này vẫn lọt nếu hai lần bấm rơi vào cùng một frame (hiếm). Để backlog, có thể dùng chung `runExclusive`.

## Fix round 1 (review HF3 của Antigravity: APPROVED, 2 NIT)

| Mã | Sửa |
|---|---|
| N1 | Nút chuyển "Chưa có tài khoản? Đăng ký" / "Đã có tài khoản? Đăng nhập" cũng bị khoá trong lúc chờ (mobile + web). |
| N2 | `busy` giờ ghi nhớ nút nào đã bấm (`"submit" \| "demo" \| null`). Chỉ nút vừa bấm đổi nhãn: nút chính hiện "Đang xử lý...", nút khách hiện "Đang tạo tài khoản khách...". Trước đây bấm "Dùng thử" thì nút **Đăng nhập** lại hiện "Đang xử lý...", dễ hiểu nhầm. |

Kiểm chứng trên web thật (Chrome headless, cùng script, đọc thêm nhãn trong lúc chờ):
```
{"guestCalls":1,"disabledInFlight":true,"labels":{"demo":"Đang tạo tài khoản khách...","submit":"Đăng nhập","toggleDisabled":true}}
```
Đã xoá 3 khách mà lần chạy này tạo trong DB dev. Lệnh kiểm tra: mobile tsc OK, `npm test` → `# pass 16 / # fail 0`; web tsc OK, `npm run build` → `✓ built`.

Hai NIT là thay đổi giao diện, chưa có bộ test component nên không có test tự động. Bằng chứng là output CDP ở trên.
