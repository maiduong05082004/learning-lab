# P5a — Chuẩn bị deploy (Claude, 2026-12-07)

Reviewer: **Antigravity** → viết `docs/reviews/P5a.md`. Chưa đụng server nào; P5b (deploy thật) chờ anh Dương chốt VPS + domain + cấp SSH key.

## Đã làm (`deploy/`)
Theo cách anh Dương đang vận hành VPS (sheet ghi chú: Nginx + certbot + git pull): **systemd + Nginx + certbot**, không Docker.

| File | Vai trò |
|---|---|
| `learning-lab-api.service` | uvicorn 1 worker ở `127.0.0.1:8710` (tránh 3000/8000/8001 mà dự án khác trên VPS dùng), user riêng `learninglab`, secret qua `EnvironmentFile`, `--proxy-headers --forwarded-allow-ips=127.0.0.1`, sandbox systemd (`ProtectSystem=strict`, chỉ ghi được `/var/lib/learning-lab`) |
| `api.env.example` | mẫu `/etc/learning-lab/api.env`: `LEARNING_LAB_ENV=production`, secret để trống (bắt buộc tự tạo), CORS theo domain |
| `nginx-learning-lab.conf` | reverse proxy; **ghi đè** `X-Forwarded-For` bằng `$remote_addr` để client không giả IP; certbot thêm khối HTTPS |
| `backup-sqlite.sh` + `learning-lab-backup.{service,timer}` | backup nhất quán bằng API backup của sqlite (an toàn khi API đang ghi), kiểm `integrity_check`, gzip, giữ 14 ngày, chạy 03:30 hằng ngày |
| `deploy.sh` | cập nhật: backup DB → `git pull --ff-only` → pip → build web → restart → chờ `/api/health`, lỗi thì in log và thoát 1 |
| `README.md` | từng bước cho lần cài đầu, nối với mobile (`EXPO_PUBLIC_API_URL`, `EXPO_PUBLIC_PRIVACY_URL`), cập nhật, khôi phục backup |

## Tiêu chí
| Tiêu chí | Kết quả | Bằng chứng |
|---|---|---|
| Unit systemd hợp lệ | ✅ | `systemd-analyze verify`: chỉ báo các đường dẫn `/opt/learning-lab/...` chưa có trên máy dev (đúng, chúng ở VPS) |
| Script bash | ✅ | `bash -n` cả hai script |
| Env mẫu chưa điền secret → API từ chối chạy | ✅ | `RuntimeError: Invalid production configuration: LEARNING_LAB_JWT_SECRET must be set…`, exit 1 |
| Chạy đúng cờ của service, production | ✅ | `/api/health` → `{"status":"ok"}`; DB production không có user demo (0) |
| Rate limit thấy IP thật qua proxy (review P1 S2) | ✅ | IP `203.0.113.1` ×11 → 10×200 rồi **429**; IP `203.0.113.2` → **200** (bucket riêng) |
| Nginx thật (`nginx:alpine`, Docker) | ✅ | `nginx -t` OK; health + `/privacy.html` qua proxy 200 |
| Client giả IP không lách được rate limit | ✅ | 11 request qua Nginx, mỗi request `X-Forwarded-For` giả khác nhau → lần 11 vẫn **429** |
| Backup + khôi phục | ✅ | trên bản sao DB dev: tạo `.db.gz`, xoá bản 20 ngày, giữ bản 3 ngày; khôi phục `integrity_check=ok`, số dòng khớp (users 14, questions 210, study_logs 26) |
| `deploy.sh` chạy trọn vẹn | ❌ chưa kiểm chứng | cần VPS thật (P5b) |
| certbot cấp chứng chỉ | ❌ chưa kiểm chứng | cần domain thật (P5b) |

## Ghi chú
- Máy dev: các script trong `backend/.venv/bin/` (uvicorn, pytest…) có shebang trỏ tới `/home/duong/.gemini/antigravity/scratch/...` (venv được tạo ở chỗ khác rồi chép sang), nên phải gọi `.venv/bin/python -m uvicorn`. Không ảnh hưởng VPS (venv tạo tại chỗ). Muốn sửa: xoá `backend/.venv` và tạo lại.
- `requirements.txt` gồm cả `pytest`/`httpx` (công cụ test) nên VPS cài thừa vài gói; vô hại.
- Cần từ anh Dương cho P5b: VPS nào, domain/subdomain, thêm public key SSH của máy này vào VPS (không dùng mật khẩu trong sheet).

## Fix round 1 (theo `docs/reviews/P5a.md`)
| Mục | Sửa | Bằng chứng |
|---|---|---|
| **S1** clone vào home không trống | `README.md` §1: home của user chuyển sang `/home/learninglab` (khoá SSH, cache npm/pip); tạo `/opt/learning-lab` trống bằng `install -d` rồi mới clone. Repo private: tạo `~/.ssh` (ssh-keygen không tự tạo, đã thử: `Saving key ... failed: No such file or directory`), sinh deploy key, `~/.ssh/config` (`IdentityFile`, `IdentitiesOnly`) với `chmod 600`, kiểm fingerprint GitHub ở lần `ssh -T` đầu tiên | Container `ubuntu:24.04` sạch chạy đúng các lệnh trong README, clone từ bản sao repo: clone OK (`f7e5215`); `~/.ssh` 700, khoá 600; `ssh -G github.com` → `identityfile ~/.ssh/github_deploy`, `identitiesonly yes`. Bước **cũ** trong cùng container: `fatal: destination path '/opt/old-ll' already exists and is not an empty directory` |
| **S2** security header | `nginx-learning-lab.conf`: `X-Content-Type-Options nosniff`, `X-Frame-Options DENY`, `Referrer-Policy strict-origin-when-cross-origin`, cùng cờ `always`, đặt ở khối `server` để khối HTTPS mà certbot thêm vào kế thừa. README §5 thêm lệnh `curl -sI` để kiểm và hướng dẫn bật HSTS **sau** khi HTTPS đã chạy ổn định (`certbot --hsts --reinstall`), kèm cảnh báo là rất khó quay lại | `nginx:alpine` + API production thật: `nginx -t` OK; `/api/health`, `/privacy.html` và trang 429 của rate limit đều có đủ 3 header; vẫn 10×401 rồi **429** khi giả `X-Forwarded-For` |
| **N1** quyền file backup + file sót lại | `backup-sqlite.sh`: `umask 077`; `trap 'rm -f -- "$out"' EXIT` | Bản cũ chạy trên DB hỏng: exit 1 và **để lại** file `.db` 0 byte (mode 644); bản backup thành công cũng mode 644. Bản mới: exit 1 và không để lại file nào; bản backup thành công mode **600**. README ghi rõ phải `sudo gunzip` khi khôi phục (trước đây thiếu `sudo`, user thường không đọc được thư mục 750) |
| **N2** `set -u` thiếu biến | `deploy.sh:13`: `${LEARNING_LAB_DB_PATH:-/var/lib/learning-lab/learning_lab.db}` | `bash -n` OK |
| **N3** Node | README §0: `node -v` phải ≥ 18 (`vite@6` có `engines: ^18 \|\| ^20 \|\| >=22`), nên dùng 20 LTS. apt của Ubuntu 22.04 chỉ có Node 12 → cài từ NodeSource | đọc `web/node_modules/vite/package.json` |

Thêm khi kiểm lại: route SPA fallback trong `backend/app/main.py` bị **path traversal**. Gọi thẳng uvicorn với `GET /..%2f..%2fbackend%2fapp%2fconfig.py` trả về nguyên mã nguồn, tức trên VPS sẽ đọc được `api.env` và file DB. Nginx tự chặn (400) vì URL sau khi chuẩn hoá vượt ra ngoài gốc, nhưng uvicorn gọi trực tiếp, ví dụ server dev `0.0.0.0:8000`, thì dính. Lỗi nằm ngoài vùng `deploy/`, tách thành **HF1** do Antigravity làm, Claude review (Telegram tin 46–48).

Lệnh kiểm tra sau fix: `bash -n` cả hai script OK; `systemd-analyze verify` chỉ báo các đường dẫn `/opt/learning-lab/...` chưa có trên máy dev; `nginx -t` OK.
