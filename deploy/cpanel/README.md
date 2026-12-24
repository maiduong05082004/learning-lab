# Deploy Learning Lab lên cPanel dùng chung (CloudLinux "Setup Python App")

Hosting hiện tại là cPanel dùng chung với site nhomkinhphuonghong.com: không có root, systemd hay Nginx, nên **không** dùng `deploy/README.md` (bản đó dành cho VPS). Server chạy LiteSpeed.

| Thành phần | URL | Trên server |
|---|---|---|
| API (FastAPI qua Passenger + a2wsgi) | `https://nhomkinhphuonghong.com/api` | app root `~/learning-lab-api`, venv `~/virtualenv/learning-lab-api/3.12` |
| Web (bản build Vite, base `/learn/`) | `https://nhomkinhphuonghong.com/learn/` | `~/public_html/learn/` |
| Chính sách quyền riêng tư | `https://nhomkinhphuonghong.com/learn/privacy.html` | trong `~/public_html/learn/` |
| SQLite | (không truy cập được qua web) | `~/learning-lab-data/learning_lab.db` (thư mục 700) |

`<cpanel-user>` là tên tài khoản cPanel (xem góc phải trên cùng của cPanel); `~` là `/home/<cpanel-user>`.

**Không đụng** các file của site nhomkinhphuonghong trong `~/public_html` (`index.html`, `assets/`, `app.js`, `.htaccess`…). Learning Lab chỉ nằm trong `public_html/api/` (thư mục selector tự tạo, chỉ chứa `.htaccess` cấu hình Passenger) và `public_html/learn/`.

## Cấu hình app (cPanel → Setup Python App)

- Python 3.12, Application root `learning-lab-api`, Application URL `nhomkinhphuonghong.com/api`.
- Startup file `passenger_wsgi.py`, entry point `application`.
- Biến môi trường (đặt trong màn hình của app, **không** ghi vào repo):
  - `LEARNING_LAB_ENV=production`
  - `LEARNING_LAB_JWT_SECRET=<openssl rand -hex 32>`. Đổi giá trị này thì mọi phiên đăng nhập hết hạn.
  - `LEARNING_LAB_CORS_ORIGINS=https://nhomkinhphuonghong.com,https://www.nhomkinhphuonghong.com`
  - `LEARNING_LAB_DB_PATH=/home/<cpanel-user>/learning-lab-data/learning_lab.db`
  - Tuỳ chọn `GEMINI_API_KEY` (Analyzer gửi ghi chú tới Gemini, xem `web/public/privacy.html`).

`passenger_wsgi.py` (file này trong repo) làm hai việc:
- Ghép lại tiền tố `/api` mà Passenger cắt khỏi đường dẫn; thiếu bước này mọi route trả 404 (`backend/tests/test_cpanel_passenger.py`).
- Tạo schema DB lúc import, vì a2wsgi không chạy sự kiện lifespan.

## Ép HTTPS cho /api

`public_html/api/.htaccess` (do selector tạo) có `RewriteEngine` riêng, nên quy tắc chuyển HTTPS trong `public_html/.htaccess` không áp dụng cho `/api`. Đã thêm vào **đầu** file, ngoài khối `CLOUDLINUX PASSENGER CONFIGURATION`:

```
RewriteEngine On
RewriteCond %{HTTPS} off
RewriteRule ^ https://%{HTTP_HOST}%{REQUEST_URI} [L,R=301]
```

Selector chỉ ghi lại phần trong khối của nó. Sau khi sửa app trong Setup Python App, kiểm lại bằng `curl -I http://nhomkinhphuonghong.com/api/health`; kết quả đúng là `301` sang `https://`.

## Cập nhật bản mới

0. **Sao lưu DB trước.** Lần khởi động đầu tiên của bản mới có thể chạy migration ghi vào DB (ví dụ P12 thêm cột `onboarded_at`, P12b cập nhật câu khởi đầu cũ). Chạy đúng lệnh của cron sao lưu (mục "Việc định kỳ" bên dưới) một lần ngay lúc này:
   - nếu cPanel có **Terminal**, dán lệnh vào đó;
   - nếu không có, thêm một Cron Job tạm, đặt chạy ở phút kế tiếp, đợi chạy xong rồi xoá cron đó.

   Mở `~/learning-lab-data/cron.log`: phải có dòng `backup: …/backups/learning_lab-<giờ hiện tại>.db.gz`. Chưa có file sao lưu mới thì chưa cập nhật.
1. Đóng gói backend ở máy dev, gồm `deploy/cpanel/passenger_wsgi.py`, `deploy/cpanel/requirements.txt` và thư mục `backend/app` (bỏ `__pycache__`), đặt cả ba ở gốc file zip.
2. Mở File Manager vào `~/learning-lab-api`, upload zip, Extract (ghi đè), rồi xoá zip.
3. Nếu `requirements.txt` đổi: vào Setup Python App, mở app, bấm **Run Pip Install** với `requirements.txt`. Selector có thể báo "content type … doesn't equal": đó chỉ là phép so sánh với trang mẫu `text/html` lúc tạo app, không phải lỗi.
4. Bấm **Restart**, rồi kiểm `curl https://nhomkinhphuonghong.com/api/health`.
   Không vào được giao diện Setup Python App (ví dụ chỉ có API token): ghi file `~/learning-lab-api/tmp/restart.txt` (nội dung bất kỳ), Passenger sẽ nạp lại app ở request kế tiếp.
5. Sau khi cập nhật cả web (bên dưới), chạy ở máy dev: `node deploy/cpanel/smoke.mjs https://nhomkinhphuonghong.com`. Script dùng một tài khoản khách tạm và xoá nó khi chạy xong. Script kiểm `/api/health`, khách mới bắt đầu ở màn hướng dẫn, Thư viện có 24 gói, đáp án câu khởi đầu không còn luôn là A, và web chạy được ở `/learn/`. Mọi dòng phải là `PASS`. Có dòng `FAIL` thì khôi phục từ file sao lưu ở bước 0 rồi báo lại.

Web: build `cd web && npx vite build --base=/learn/`, zip nội dung `dist/`, upload vào `~/public_html/learn/` rồi Extract. Chỉ ghi vào thư mục `learn/`.

## Việc định kỳ (Cron Jobs). Đã bật 07/12/2026, anh Dương duyệt

Server dùng giờ Việt Nam. `deploy/backup-sqlite.sh` đã upload vào `~/learning-lab-api/`. Lần chạy thử đầu tiên: `backup: …/backups/learning_lab-20261207-113602.db.gz` (quyền 0600) và `guest cleanup: deleted 0 guest account(s)`. Xem log tại `~/learning-lab-data/cron.log`.

```
# 03:00 — sao lưu SQLite (giữ 14 ngày) vào ~/learning-lab-data/backups
0 3 * * *  cd /home/<cpanel-user>/learning-lab-api && PATH=/home/<cpanel-user>/virtualenv/learning-lab-api/3.12/bin:/usr/bin:/bin LEARNING_LAB_DB_PATH=/home/<cpanel-user>/learning-lab-data/learning_lab.db BACKUP_DIR=/home/<cpanel-user>/learning-lab-data/backups /bin/bash backup-sqlite.sh >> /home/<cpanel-user>/learning-lab-data/cron.log 2>&1
# 03:30 — xoá tài khoản khách bỏ hoang (7 ngày chưa học / 90 ngày không hoạt động)
30 3 * * * cd /home/<cpanel-user>/learning-lab-api && LEARNING_LAB_DB_PATH=/home/<cpanel-user>/learning-lab-data/learning_lab.db /home/<cpanel-user>/virtualenv/learning-lab-api/3.12/bin/python -m app.guests >> /home/<cpanel-user>/learning-lab-data/cron.log 2>&1
```


## Gỡ bỏ

Trong Setup Python App bấm Destroy app `learning-lab-api`, rồi xoá `~/learning-lab-api`, `~/public_html/learn` và `~/learning-lab-data` (DB chứa dữ liệu người dùng: sao lưu trước nếu cần).
