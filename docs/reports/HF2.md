# HF2: bản phát hành mobile chỉ gọi API qua HTTPS

- Chủ phase: Claude · Reviewer: Antigravity · Ngày: 2026-12-07
- Nguồn: review P7-prep M2. `docs/STORE_LISTING.md` khai báo "dữ liệu được mã hoá khi truyền", nhưng client mobile chỉ báo lỗi khi `EXPO_PUBLIC_API_URL` rỗng. Một profile EAS lỡ đặt `http://…` thì bản phát hành vẫn gửi mật khẩu và token qua HTTP thường.

## Đã làm

- Thêm `releaseApiUrl(raw)` trong file mới `mobile/src/api/releaseApiUrl.ts`. Hàm cắt khoảng trắng và dấu `/` cuối, rồi xử lý ba trường hợp:
  - Thiếu URL: giữ nguyên thông báo cũ, "Bản build thiếu EXPO_PUBLIC_API_URL…".
  - URL không có dạng `https://<host>[/path]`: báo lỗi "EXPO_PUBLIC_API_URL phải là địa chỉ HTTPS (https://tên-miền), đang là "…"".
  - URL hợp lệ: trả về URL.
- Kiểm tra bằng regex, không dùng `new URL()`, vì polyfill URL của React Native chưa có `protocol`/`host`.
- `mobile/src/api/client.ts`: nhánh bản phát hành (`!canEditApiUrl`) của `getApiBaseUrl` gọi `releaseApiUrl(BUILD_API_URL)`. Bản dev không đổi gì, vẫn được dùng `http://` tới LAN hoặc emulator.
- Lỗi ném ra là `Error` thường, không phải `ApiError` 401, nên app hiện màn "Chưa kết nối được Backend" kèm thông báo trên. App không xoá token và không tạo khách mới (`mobile/App.tsx`, nhánh `!isAuthError`).

## File đã đụng

| File | Thay đổi |
|---|---|
| `mobile/src/api/releaseApiUrl.ts` | mới, 18 dòng |
| `mobile/tests/releaseApiUrl.test.ts` | mới, 4 test |
| `mobile/src/api/client.ts` | +3 / −7 |

Không thêm dependency.

## Test tái hiện: fail trước, pass sau

Bước 1: tách nguyên logic cũ (chỉ kiểm tra rỗng) ra `releaseApiUrl.ts`, rồi chạy test mới:

```
ok 1 - accepts https URLs and drops trailing slashes
ok 2 - a missing URL is a clear build error
not ok 3 - plain http is refused, so passwords and tokens never travel unencrypted
  error: 'Missing expected exception: http://api.example.com'
not ok 4 - malformed URLs are refused
  error: 'Missing expected exception: api.example.com'
# pass 2
# fail 2
```

Bước 2: thêm kiểm tra HTTPS, chạy lại → 4/4 pass (xem output đầy đủ bên dưới).

## Lệnh kiểm tra

```
$ cd mobile && npx tsc --noEmit        → không lỗi
$ npm test                             → # pass 11 / # fail 0
$ npx expo-doctor                      → 18/18 checks passed. No issues detected!
```

Kiểm chứng trên bundle release thật:
- Chạy `EXPO_PUBLIC_API_URL=http://api.example.com npx expo export --platform android`.
- Trong file Hermes `.hbc` có chuỗi regex `^https:\/\/[^/\s?#]+(\/\S*)?$`. Thông báo lỗi tìm thấy ở dạng UTF-16 (`strings -el`: "EXPO_PUBLIC_API_URL ph… HTTPS (https://t…").
- Vậy nhánh chặn có trong bản phát hành.

Backend và web không đổi trong phase này nên không chạy lại.

## Tiêu chí

| Tiêu chí | Kết quả | Bằng chứng |
|---|---|---|
| Bản phát hành từ chối `http://` | ✅ | test 3; nhánh `!canEditApiUrl` ở `client.ts` |
| Bản phát hành từ chối URL sai định dạng (thiếu scheme, thiếu host, có khoảng trắng, `ftp://`) | ✅ | test 4 |
| URL `https://` hợp lệ vẫn chạy, bỏ dấu `/` cuối như trước | ✅ | test 1 |
| Thiếu URL vẫn báo như cũ | ✅ | test 2 |
| Bản dev vẫn dùng được `http://` (LAN, emulator) | ✅ | `inferDefaultApiUrl`/AsyncStorage không đổi (`git diff`) |
| Có trong bundle release thật | ✅ | `expo export` + `strings` ở trên |
| Chạy trên máy thật với URL http, thấy màn lỗi | ❌ chưa chạy | máy này không có thiết bị/emulator. Đưa vào `docs/QA_CHECKLIST.md` khi có build P6b |

## Còn lại / lệch kế hoạch

- `EXPO_PUBLIC_PRIVACY_URL` (link chính sách mở bằng trình duyệt) chưa bị chặn `http://`. Rủi ro thấp vì link này không mang token. Để backlog.
- `mobile/eas.json` chưa đặt `EXPO_PUBLIC_API_URL`. Việc này làm ở P5b/P6b, khi có domain.

## Fix round 1 (review HF2 của Antigravity: APPROVED, 2 NIT)

| Mã | Sửa | Test |
|---|---|---|
| N1 | Regex bắt host bắt đầu bằng ký tự tên (không phải `:` hay `@`): `https://:8443`, `https://@example.com` bị từ chối. | `a host is required before the port (review HF2 N1)` |
| N2 | Thông báo lỗi trích URL đúng như cấu hình (trước khi cắt `/` cuối): `"https://"` thay vì `"https:"`. | `the error quotes the URL as configured (review HF2 N2)` |

Fail trước:
```
not ok 5 - a host is required before the port (review HF2 N1)
  error: 'Missing expected exception: https://:8443'
not ok 6 - the error quotes the URL as configured (review HF2 N2)
  error: 'EXPO_PUBLIC_API_URL phải là địa chỉ HTTPS (https://tên-miền), đang là "https:".'
# pass 4
# fail 2
```
Pass sau: `cd mobile && npx tsc --noEmit` không lỗi; `npm test` → `# pass 16 / # fail 0`.
