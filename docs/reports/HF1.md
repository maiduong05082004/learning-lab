# HF1 — Harden SPA Fallback & `/api/*` 404 Handling

## 1. Mục tiêu
Khắc phục rủi ro path traversal / symlink escape ở phần phục vụ SPA (`web/dist`) trong `backend/app/main.py`, đồng thời đảm bảo mọi route `/api` và `/api/*` không tồn tại (bao gồm cả `GET` lẫn `POST`/`PUT`/`PATCH`/`DELETE`) luôn trả về JSON `404` thay vì fallback sang `index.html` hoặc trả nhầm `405`.

## 2. Thay đổi đã thực hiện

### `backend/app/main.py`
Trong `create_app()` khi `config.WEB_DIST_DIR.exists()`:
- Chuẩn hoá thư mục gốc: `dist_root = config.WEB_DIST_DIR.resolve()`.
- Mount `/assets` an toàn: chỉ mount `StaticFiles(directory=str(assets_dir))` khi `assets_dir.exists()` và `assets_dir.resolve().is_relative_to(dist_root)` (Starlette `StaticFiles` mặc định `follow_symlink=False`, dùng `realpath` + `commonpath`).
- Thay `@app.get("/{full_path:path}")` bằng `@app.exception_handler(404)` (`serve_spa_or_404`):
  1. **Chặn `/api` và `/api/*` trả `404` JSON**: Nếu `path == "/api"` hoặc `path.startswith("/api/")`, trả `JSONResponse(status_code=404, content={"detail": detail})` với `detail` từ `HTTPException` (mặc định `"Not Found"`). Không bao giờ fallback sang `index.html`; các method không hợp lệ trên route API thật (như `POST /api/health`) vẫn giữ nguyên `405 Method Not Allowed`.
  2. **Không fallback `/assets/*` sang `index.html`**: Nếu `/assets` được mount và request thuộc `/assets` hoặc `/assets/*` bị 404, trả `404` JSON.
  3. **Chỉ fallback SPA cho `GET`/`HEAD`**: Các HTTP method khác trả `404` JSON.
  4. **Chặn path traversal, backslash & null byte**: Kiểm tra `unquote(full_path)` và `full_path` — từ chối bằng `404` nếu chứa `\x00`, `\`, hoặc `".."` trong `Path(decoded_path).parts`.
  5. **Kiểm tra boundary sau `resolve()` (chặn symlink escape & absolute path)**:
     - Resolve `candidate = (dist_root / full_path).resolve()` (bắt `(OSError, ValueError)` -> `404`).
     - Bắt buộc `candidate.is_relative_to(dist_root)` -> nếu nằm ngoài `dist_root`, trả `404`.
  6. **Phục vụ file hợp lệ hoặc `index.html` an toàn**:
     - Nếu `full_path` khác rỗng và `candidate.is_file()`, trả `FileResponse(str(candidate))`.
     - Khi fallback về `index.html`, resolve `(dist_root / "index.html").resolve()` và kiểm tra `index_file.is_relative_to(dist_root)` và `index_file.is_file()` trước khi trả về.

### `backend/tests/test_spa_fallback.py`
Hoàn thiện bộ test (31 test cases) kiểm tra:
- **Chặn traversal & symlink escape**:
  - Encoded dot-segments & backslash traversal (`/..%2f..%2fapi.env`, `/..%5c..%5capi.env`, `/assets%2f..%2f..%2f..%2fapi.env`, `/assets/..%2f..%2fapi.env`, `/privacy.html%2f..%2f..%2f..%2fapi.env`, `/..%2f..%2fbackend%2fapp%2fconfig.py`) -> `404`, không rò rỉ secret.
  - Symlink trỏ ra ngoài `dist` (`/leak.txt` và `/assets/leak.js` trỏ tới `api.env`) và asset không tồn tại (`/assets/nonexistent.js`) -> `404`, không rò rỉ secret.
  - Null byte (`/index.html%00`) -> `404`.
  - Raw ASGI path chưa chuẩn hoá (`/../../.env`, `/../../api.env`, `/assets/../../backend/app/config.py`, `/assets/../../api.env`, `//etc/passwd`) -> `404`, không trả `index.html`.
  - Normalized dot-segments (`/../../.env`, `/assets/../../backend/app/config.py`) -> không bao giờ rò rỉ nội dung ngoài `dist`.
- **Route `/api/*` trả `404` JSON**:
  - `GET /api`, `GET /api/`, `GET /api/does-not-exist`, `GET /api/auth/nope`, `GET /api/nonexistent`, `GET /api/auth/unknown` -> `404`, `content-type: application/json`, body `{"detail": "Not Found"}`.
  - `POST`, `PUT`, `PATCH`, `DELETE /api/nonexistent` -> trả đúng `404` JSON `{"detail": "Not Found"}`, không fallback `index.html`.
  - `GET /api/health` -> `200` (`status == "ok"`), và `POST /api/health` -> `405` (giữ nguyên hành vi method mismatch của API thật).
- **Phục vụ SPA & static assets hợp lệ**:
  - `/privacy.html`, `/assets/app.js` -> `200` đúng nội dung.
  - `/`, `/learn`, `/vault`, `/study/session/3` -> `200` trả `index.html`.

## 3. Kết quả kiểm thử (`pytest`)

Chạy toàn bộ test suite backend trong `backend/`:

```text
$ .venv/bin/python -m pytest -q
.......................................................................  [100%]
=============================== warnings summary ===============================
.venv/lib/python3.13/site-packages/fastapi/testclient.py:1
  /home/duong/www/learning-lab/backend/.venv/lib/python3.13/site-packages/fastapi/testclient.py:1: StarletteDeprecationWarning: Using `httpx` with `starlette.testclient` is deprecated; install `httpx2` instead.
    from starlette.testclient import TestClient as TestClient  # noqa

-- Docs: https://docs.pytest.org/en/stable/how-to/capture-warnings.html
71 passed, 1 warning in 4.35s
```

Chạy riêng `tests/test_spa_fallback.py -v`:
- `31 passed, 1 warning in 1.72s` (tất cả 31 cases trong `test_spa_fallback.py` đều PASSED).

## 4. Trạng thái Git
- Không commit/push theo đúng yêu cầu.
