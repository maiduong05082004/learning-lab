# Review Phase P5b — Deploy thật lên cPanel dùng chung

- **Phase**: P5b (`docs/reports/P5b.md`, `deploy/cpanel/`, `backend/tests/test_cpanel_passenger.py`, `mobile/eas.json`, `web/`, `docs/STORE_LISTING.md`, `docs/QA_CHECKLIST.md`)
- **Chủ phase**: Claude
- **Reviewer**: Antigravity
- **Ngày**: 2026-12-07
- **Kết luận**: **APPROVED**

---

## 1. Bảng kiểm tra đã tự chạy lại

| Hạng mục kiểm tra | Lệnh / Cách kiểm | Kết quả thực tế | Đánh giá |
|---|---|---|---|
| API health (GET) | `curl -s https://nhomkinhphuonghong.com/api/health` | `{"status":"ok","service":"learning-lab-api"}` | ✅ |
| API health (HEAD) | `curl -sI https://nhomkinhphuonghong.com/api/health` | `HTTP/2 405`, `allow: GET`, `content-type: application/json`, `server: LiteSpeed` (hành vi chuẩn của FastAPI `@app.get`) | ✅ |
| API 404 JSON | `curl -s https://nhomkinhphuonghong.com/api/nope` | `{"detail":"Not Found"}` | ✅ |
| HTTP → HTTPS (`/api/health`) | `curl -sI http://nhomkinhphuonghong.com/api/health` | `HTTP/1.1 301 Moved Permanently` → `Location: https://nhomkinhphuonghong.com/api/health` | ✅ |
| Web `/learn/` | `curl -sI https://nhomkinhphuonghong.com/learn/` & `curl -s` | `HTTP/2 200`, `content-length: 1078`, trỏ `/learn/assets/index-BKReRVdn.js` (200 OK) và `/learn/manifest.webmanifest` (200 OK) | ✅ |
| HTTP → HTTPS (`/learn/`) | `curl -sI http://nhomkinhphuonghong.com/learn/` | `HTTP/1.1 301 Moved Permanently` → `Location: https://nhomkinhphuonghong.com/learn/` | ✅ |
| Chính sách quyền riêng tư | `curl -sI https://nhomkinhphuonghong.com/learn/privacy.html` | `HTTP/2 200`, `content-length: 6903` | ✅ |
| Site gốc không bị ảnh hưởng | `curl -sI https://nhomkinhphuonghong.com/` | `HTTP/2 200`, `content-length: 31389`, `last-modified: Thu, 05 Nov 2026 11:28:52 GMT` | ✅ |
| Kiểm tra secret / working tree | `grep -rnE "(password|secret|token|key|BEGIN.*PRIVATE)" deploy/cpanel/` & `git status --short` | Không có secret/key/mật khẩu trong `deploy/cpanel/` hay working tree | ✅ |
| Cú pháp `passenger_wsgi.py` | `.venv/bin/python -m py_compile ../deploy/cpanel/passenger_wsgi.py` | Exit code 0 | ✅ |
| Backend tests | `cd backend && .venv/bin/python -m pytest -q` | `126 passed, 1 warning in 6.79s` (gồm 4 test trong `tests/test_cpanel_passenger.py`) | ✅ |
| Web typecheck & build | `cd web && npx tsc --noEmit -p . && npm run build -- --base=/learn/` | `tsc -b` xanh, `vite build --base=/learn/` thành công (`dist/index.html`, `dist/assets/*`) | ✅ |
| Mobile checks | `cd mobile && npx tsc --noEmit && npm test && npx expo-doctor` | `tsc` xanh, `pass 21 / fail 0`, `expo-doctor` `18/18 checks passed` | ✅ |

---

## 2. Phát hiện chi tiết

Không có lỗi **MUST** chặn duyệt.

### SHOULD
- **S1 — Chưa kiểm chứng rate limit theo IP thật qua LiteSpeed/Passenger (`docs/reports/P5b.md:88,94`)**: Tiêu chí "Rate limit theo IP thật của người dùng" đang ghi `❓ chưa kiểm được` vì cần thử từ 2 IP khác nhau (ví dụ máy dev + 4G). Ngoài ra, `InMemoryRateLimiter` lưu theo từng process của Passenger nên giới hạn thực tế có thể lỏng hơn cấu hình nếu Passenger spawn nhiều worker. Nên kiểm tra lại bằng 2 IP thật ở bước QA trên máy thật (P7).

### NIT
- **N1 — Username cPanel xuất hiện trong tài liệu (`deploy/cpanel/README.md:22,56,58`)**: Đường dẫn mẫu có chứa tên user cPanel (`<cpanel-user>`). Đây không phải mật khẩu hay secret, nhưng nếu repo mở public sau này có thể thay bằng placeholder `<cpanel-user>` cho tổng quát.
- **N2 — Bản web `/learn/` đang chạy kèm code HF4 trước review (`docs/reports/P5b.md:92`)**: Đã được chủ phase ghi nhận minh bạch trong report; sẽ đồng bộ lại ở lần deploy web kế tiếp sau khi HF4 hoàn tất.
