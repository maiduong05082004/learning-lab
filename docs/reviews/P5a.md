# Review P5a — Chuẩn bị deploy (`deploy/`) (reviewer: Antigravity, 2026-12-07)

Kết luận: **APPROVED**. 0 MUST, 2 SHOULD, 3 NIT.

> Ghi chú môi trường kiểm tra: `deploy.sh` trọn vẹn và `certbot --nginx` chưa thể chạy thật vì chưa có VPS và domain (giữ trạng thái `❌ chưa kiểm chứng`, sẽ kiểm ở P5b đúng như `docs/reports/P5a.md`). Không chỉnh sửa bất kỳ file nào trong `deploy/`.

## Đã tự kiểm lại
| Tiêu chí | Kết quả reviewer | Bằng chứng |
|---|---|---|
| Cú pháp bash (`backup-sqlite.sh`, `deploy.sh`) | ✅ | `bash -n deploy/backup-sqlite.sh deploy/deploy.sh` → `bash -n OK` (exit 0) |
| Unit `systemd` (`api.service`, `backup.service`, `backup.timer`) | ✅ | `systemd-analyze verify deploy/learning-lab-api.service deploy/learning-lab-backup.service deploy/learning-lab-backup.timer` → chỉ báo 2 đường dẫn `/opt/learning-lab/...` chưa tồn tại trên máy dev; không có lỗi cấu hình unit. API chạy non-root `User=learninglab`/`Group=learninglab`, sandbox `ProtectSystem=strict`, `ReadWritePaths=/var/lib/learning-lab`, cổng `127.0.0.1:8710` (tránh 3000/8000/8001) |
| `Nginx` config (`nginx -t` qua Docker) | ✅ | `docker run --rm -v .../deploy/nginx-learning-lab.conf:/etc/nginx/conf.d/learning-lab.conf:ro nginx:alpine nginx -t` → `syntax is ok`, `test is successful` |
| `api.env.example` từ chối chạy khi thiếu secret | ✅ | Load `deploy/api.env.example` và chạy `.venv/bin/python -c "import app.main"` → `RuntimeError: Invalid production configuration: LEARNING_LAB_JWT_SECRET must be set...` (exit 1); không có secret thật commit trong `deploy/` |
| Uvicorn production + `--proxy-headers` + `/api/health` | ✅ | Chạy `.venv/bin/python -m uvicorn app.main:app --host 127.0.0.1 --port 8710 --workers 1 --proxy-headers --forwarded-allow-ips=127.0.0.1` với `LEARNING_LAB_ENV=production`: `/api/health` trả `{"status":"ok","service":"learning-lab-api"}`; DB production có `0` user demo; `POST /api/auth/login` với `X-Forwarded-For: 203.0.113.1` ×11 trả `10×401` rồi `429`, IP `203.0.113.2` trả `401` (bucket riêng) |
| Chống giả mạo `X-Forwarded-For` qua Nginx thật | ✅ | Chạy `nginx:alpine` (`--network host`) dùng `deploy/nginx-learning-lab.conf` (đổi port `80` → `18080` tạm thời): `/api/health` trả `200`, `/privacy.html` trả `200`; 11 request `POST /api/auth/login` với 11 header `X-Forwarded-For: 198.51.100.1..11` khác nhau qua Nginx vẫn trả `10×401` rồi **429** ở lần 11 (do `proxy_set_header X-Forwarded-For $remote_addr;` ghi đè hoàn toàn) |
| Backup SQLite (`backup-sqlite.sh`) + khôi phục (`README.md:79`) | ✅ | Chạy trên bản sao tạm DB dev: tạo `learning_lab-*.db.gz`, tự xoá bản cũ 20 ngày, giữ bản 3 ngày; khôi phục bằng `gunzip -c` cho `PRAGMA integrity_check` = `ok`, số dòng khớp (`users=14`, `questions=210`, `study_logs=26`) |
| Backend test suite (`pytest -q`) | ✅ | `40 passed, 1 warning in 2.31s` |
| `deploy.sh` trọn vẹn & `certbot --nginx` | ❌ chưa kiểm chứng | Cần VPS + domain thật (P5b) |

## MUST
Không có.

## SHOULD
- **S1.** `deploy/README.md:16-17,20`: Lệnh `sudo useradd --system --create-home --home-dir /opt/learning-lab --shell /usr/sbin/nologin learninglab` tạo `/opt/learning-lab` và chép sẵn các file từ `/etc/skel` (`.bashrc`, `.profile`, `.bash_logout`, ...; ngoài ra bước deploy key ở dòng 20 cũng tạo `.ssh/`). Khi chạy tiếp `sudo -u learninglab -H git clone ... /opt/learning-lab` ở dòng 17, `git clone` sẽ báo lỗi `fatal: destination path '/opt/learning-lab' already exists and is not an empty directory`. Nên sửa hướng dẫn sang dùng `git init` + `git remote add origin` + `git pull` (hoặc tạo `/opt/learning-lab` trống / `--no-create-home` nếu không cần home ở đó) trước khi chạy P5b.
- **S2.** `deploy/nginx-learning-lab.conf:3-19`: Chưa có các security header cơ bản (`X-Content-Type-Options "nosniff";`, `X-Frame-Options "SAMEORIGIN";`, `Referrer-Policy "strict-origin-when-cross-origin";`) cho web SPA/API, và ở `deploy/README.md:54` có thể cân nhắc thêm `--hsts` cho `certbot --nginx` sau khi xác nhận HTTPS chạy ổn định.

## NIT
- **N1.** `deploy/backup-sqlite.sh:9-26`: Nên thêm `umask 077` ở đầu script để file `.db`/`.db.gz` sinh ra chỉ owner `learninglab` đọc được (dù thư mục cha `/var/backups/learning-lab` đã có mode `750`), và thêm `trap 'rm -f "$out"' ERR` để không để sót file `.db` chưa nén nếu `PRAGMA integrity_check` thất bại.
- **N2.** `deploy/deploy.sh:13`: `LEARNING_LAB_DB_PATH="$LEARNING_LAB_DB_PATH"` sẽ lỗi `unbound variable` (do `set -u` ở dòng 4) nếu `/etc/learning-lab/api.env` không khai báo biến này; nên dùng `${LEARNING_LAB_DB_PATH:-/var/lib/learning-lab/learning_lab.db}`.
- **N3.** `deploy/README.md:9-11`: Mục 0 liệt kê `Node.js ≥ 20 + npm`, nhưng lệnh `apt install` ở dòng 11 chưa cài `nodejs`/`npm` (và repo mặc định của Ubuntu 22.04 chỉ có Node < 20). Nên ghi chú ngắn lệnh kiểm tra `node -v` / cài Node 20+ nếu VPS chưa có.

## Re-review Fix round 1: APPROVED
Xác nhận lại các chỉnh sửa trong `deploy/` đối chiếu với `docs/reports/P5a.md` (`Fix round 1`):
- **S1 (`deploy/README.md:16-37`)**: Đã tách home của `learninglab` sang `/home/learninglab`, tạo `/opt/learning-lab` trống bằng `install -d` trước khi `git clone`; nhánh repo private đã bổ sung tạo `~/.ssh` (`700`), sinh deploy key, tạo `~/.ssh/config` (`IdentityFile`, `IdentitiesOnly yes`) với `chmod 600` và nhắc kiểm tra fingerprint GitHub ở lần `ssh -T` đầu tiên.
- **S2 (`deploy/nginx-learning-lab.conf:10-13`, `deploy/README.md:73,75`)**: Đã thêm 3 security header (`X-Content-Type-Options "nosniff"`, `X-Frame-Options "DENY"`, `Referrer-Policy "strict-origin-when-cross-origin"`) với cờ `always` ở cấp `server` (kế thừa cho `location /`, khối HTTPS do certbot sinh ra, và áp dụng cả cho phản hồi lỗi như `429`); `README.md` đã thêm lệnh `curl -sI` kiểm tra và hướng dẫn bật `--hsts --reinstall` sau khi HTTPS ổn định.
- **N1 (`deploy/backup-sqlite.sh:4,13`, `deploy/README.md:94,98`)**: Đã thêm `umask 077` và `trap 'rm -f -- "$out"' EXIT`; kiểm thử thực tế trên bản sao DB tạm cho file `.db.gz` mode `600`, và khi chạy trên DB hỏng thì thoát lỗi mà không để sót file `.db` tạm. `README.md` đã cập nhật `sudo gunzip -c` khi khôi phục.
- **N2 (`deploy/deploy.sh:13`)**: Đã dùng `${LEARNING_LAB_DB_PATH:-/var/lib/learning-lab/learning_lab.db}`, tránh lỗi `unbound variable` dưới `set -u`.
- **N3 (`deploy/README.md:12,14`)**: Đã ghi rõ yêu cầu `node -v` ≥ 18 (khuyên dùng 20 LTS) và hướng dẫn cài từ NodeSource nếu VPS (như Ubuntu 22.04) chỉ có Node 12.
- **Kiểm tra lại lệnh**: `bash -n deploy/*.sh` → `bash -n OK` (exit 0); `docker run --rm -v ".../deploy/nginx-learning-lab.conf:/etc/nginx/conf.d/learning-lab.conf:ro" nginx:alpine nginx -t` → `syntax is ok`, `test is successful` (exit 0); `systemd-analyze verify` chỉ báo 2 đường dẫn `/opt/learning-lab/...` chưa tồn tại trên máy dev.
