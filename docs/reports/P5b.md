# P5b: deploy thật lên cPanel dùng chung

- Chủ phase: Claude · Reviewer: Antigravity · Ngày: 2026-12-07
- Anh Dương duyệt trong Claude Code: dùng tài khoản cPanel để tạo Python App và up web. Vị trí do anh chọn: `/api` + `/learn`, vì `public_html` đang chứa site thật của nhomkinhphuonghong.com.
- Lệch kế hoạch: P5a viết cho VPS (systemd + Nginx + certbot). Hosting thật là cPanel dùng chung (CloudLinux, LiteSpeed) nên phải làm lại theo `deploy/cpanel/README.md`. Bản VPS trong `deploy/` giữ nguyên để dùng sau.

## Kết quả

| | URL |
|---|---|
| API | https://nhomkinhphuonghong.com/api (health: `{"status":"ok"}`) |
| Web | https://nhomkinhphuonghong.com/learn/ |
| Chính sách | https://nhomkinhphuonghong.com/learn/privacy.html |

## Đã làm trên server

Mọi thao tác chạy qua phiên cPanel: UAPI/API2 và API của CloudLinux selector, đúng các API mà giao diện cPanel dùng. Không cài SSH key, không có quyền truy cập nào còn lại sau khi anh Dương đổi mật khẩu.

1. Đọc trước khi ghi:
   - Tên miền: `nhomkinhphuonghong.id.vn` không phân giải công khai; site thật là `.com`, DNS ở Spaceship.
   - `public_html`: site kia đang nằm ở đó.
   - `.htaccess` gốc chỉ chuyển HTTPS.
   - Server có Python 3.10–3.13.
2. Tạo `~/learning-lab-data` (quyền 700) cho SQLite, nằm ngoài `public_html`.
3. Selector `create`:
   - app `learning-lab-api`, Python 3.12, URI `api`, domain `nhomkinhphuonghong.com`;
   - `passenger_wsgi.py:application`;
   - 4 biến môi trường. Secret JWT tạo bằng `secrets.token_hex(32)`, không in ra và không ghi vào repo; bản local đã xoá.
4. Upload và giải nén code (`passenger_wsgi.py`, `requirements.txt`, `app/`), xoá zip. Chạy `install-modules`, rồi restart.
5. Web: build `--base=/learn/`, tạo `public_html/learn/` (trước đó chưa có), upload và giải nén, xoá zip.
6. Thêm quy tắc ép HTTPS vào đầu `public_html/api/.htaccess`, ngoài khối CloudLinux. Bản gốc đã lưu trước khi sửa.
7. Site nhomkinhphuonghong không bị đụng. Kiểm sau mỗi bước: `.htaccess` gốc vẫn 999 byte, trang chủ vẫn 200 và 31389 byte.

## Thay đổi trong repo

| File | Vì sao |
|---|---|
| `deploy/cpanel/passenger_wsgi.py` (mới) | Passenger cắt `/api` khỏi đường dẫn, file này ghép lại; tạo schema lúc import vì a2wsgi không chạy lifespan |
| `deploy/cpanel/requirements.txt` (mới) | Thư viện cần khi chạy (fastapi, pydantic, httpx, **a2wsgi**), cùng phiên bản test local |
| `deploy/cpanel/README.md` (mới) | Cấu trúc, biến môi trường, cách cập nhật, ép HTTPS, cron, gỡ bỏ |
| `backend/tests/test_cpanel_passenger.py` (mới) | 4 test: có/không có `SCRIPT_NAME`, ghi DB, 404 JSON |
| `mobile/eas.json` | `EXPO_PUBLIC_API_URL=https://nhomkinhphuonghong.com`, `EXPO_PUBLIC_PRIVACY_URL=…/learn/privacy.html` cho `preview` và `production` |
| `web/src/pages/VaultAndHistoryViews.tsx` | Link chính sách dùng `import.meta.env.BASE_URL`, nên chạy được ở cả `/` lẫn `/learn/` |
| `web/src/vite-env.d.ts` (mới) | Khai báo kiểu `vite/client` cho `import.meta.env` |
| `web/public/privacy.html`, `web/public/manifest.webmanifest` | Link "Quay lại" `./` và `start_url: "."` (đường dẫn tương đối) |
| `docs/STORE_LISTING.md`, `docs/QA_CHECKLIST.md` | Điền URL thật; bằng chứng "encrypted in transit" theo hạ tầng thật |

Dependency mới: `a2wsgi` (cầu nối WSGI → ASGI, thuần Python), vì Passenger chỉ gọi WSGI. Chỉ cài trên server, và trong `backend/.venv` để chạy test. Không thêm vào `backend/requirements.txt`; test tự bỏ qua nếu máy chưa cài.

## Bằng chứng

Không có bước ghép tiền tố thì API trả 404 (chạy local với a2wsgi):
```
without prefix fix: 404 Not Found b'{"detail":"Not Found"}'
```

Trên production:
```
GET  /api/health              → 200 application/json {"status":"ok",...}
GET  /api/nope                → 404 {"detail":"Not Found"}
POST /api/auth/login (sai)    → 401 {"detail":"Email hoặc mật khẩu không đúng"}
POST /api/auth/register (sai) → 422, msg "Tên: cần ít nhất 2 ký tự"
PUT  /api/health              → 405 {"detail":"Method Not Allowed"}   (LiteSpeed không thay body bằng ErrorDocument)
http://…/api/health           → 301 https://…/api/health  (sau bước 6; trước đó trả 200 qua HTTP)
http://…/learn/               → 301 https://…/learn/
Luồng khách: POST /auth/guest → stats → queue (3 thẻ) → DELETE /auth/me 200 → token cũ 401
Chrome headless mở /learn/: app chạy, có token khách, không lỗi khởi động; khách test đã xoá (200)
~/learning-lab-data/learning_lab.db tồn tại, không tải được qua web
```

Lệnh kiểm tra (sau mọi thay đổi):
```
backend: 126 passed
web: tsc OK, npm run build ✓
mobile: tsc OK, npm test # pass 21 / # fail 0, expo-doctor 18/18
```

## Tiêu chí

| Tiêu chí | Kết quả |
|---|---|
| API chạy thật qua HTTPS | ✅ |
| Web chạy thật, không đè site kia | ✅ |
| HTTP bị chuyển sang HTTPS (cả `/api`) | ✅ |
| DB ngoài web root, secret không nằm trong repo | ✅ |
| Bản build mobile trỏ về server thật | ✅ `mobile/eas.json` (chưa build: chờ P6b, cần tài khoản Expo) |
| Sao lưu DB hằng ngày + dọn khách bỏ hoang | ✅ Anh Dương duyệt trong Claude Code. Đặt tạm cron mỗi phút để chạy thử: `backup: …/learning_lab-20261207-113602.db.gz` (0600) và `guest cleanup: deleted 0 guest account(s)`. Sau đó đổi sang `0 3 * * *` và `30 3 * * *`; `listcron` chỉ còn đúng 2 dòng này |
| Rate limit theo IP thật của người dùng | ❓ chưa kiểm được. Code dùng `REMOTE_ADDR` (LiteSpeed điền IP client). Cần thử từ một IP khác (vd. điện thoại 4G): 11 lần đăng nhập sai liên tiếp từ máy A bị 429, máy B vẫn đăng nhập được |

## Còn lại

- **Bản web đang chạy đã gồm code HF4 (đăng xuất thật) của Antigravity lúc HF4 chưa được review.** Bản build lấy từ working tree lúc đó; lỗi của Claude khi đóng gói. Đã kiểm luồng đăng xuất khách chạy đúng (Chrome headless). Các điểm review HF4 sẽ lên ở lần deploy sau, khi anh Dương cấp lại quyền.
- Đã đăng xuất phiên cPanel và huỷ mọi file chứa mật khẩu/token ở máy local. Không có SSH key nào được tạo.
- Rate limiter lưu trong bộ nhớ của từng process. Passenger có thể chạy nhiều process, nên giới hạn thực tế có thể lỏng hơn cấu hình. Chấp nhận được ở quy mô hiện tại.
- Learning Lab đang nằm dưới tên miền của một công ty nhôm kính. Store vẫn duyệt được, nhưng nên có tên miền riêng trước khi phát hành rộng.
- Anh Dương đổi mật khẩu cPanel: mật khẩu cũ đã lộ qua nhóm Telegram và qua API DeepSeek/OpenRouter.

## Fix round 1 (sau review của Antigravity: APPROVED)

- **N1:** `deploy/cpanel/README.md` thay tên user cPanel bằng `<cpanel-user>` và giải thích placeholder ở đầu file. Kiểm bằng grep: tên user không còn trong `deploy/` và `docs/reports/`. Riêng `docs/reviews/P5b.md` vẫn nhắc tên này khi nêu phát hiện; đó là file của reviewer nên không sửa.
- **S1** (kiểm rate limit bằng 2 IP thật) chuyển sang QA trên máy thật ở P7 (`docs/QA_CHECKLIST.md`).
- **N2** (deploy lại web sau HF4): HF4 đã APPROVED. Lần deploy tới gồm HF4 fix round và các phase P11–P13. Cần anh Dương cấp quyền cPanel lần nữa.

