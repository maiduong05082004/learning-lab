# Review HF1 — Path traversal ở route SPA fallback (reviewer: Claude, 2026-12-07)

Kết luận: **APPROVED**. 0 MUST, 1 SHOULD, 1 NIT. Nên sửa S1 trước khi gom commit, vì một test sẽ treo nếu lỗi quay lại.

## Đã tự kiểm lại
| Tiêu chí | Kết quả | Bằng chứng |
|---|---|---|
| `pytest -q` | ✅ | `65 passed, 1 warning` |
| Server dev thật (`0.0.0.0:8000`, `--reload`, đang chạy code HF1) | ✅ | `curl --path-as-is`: `/..%2f..%2fbackend%2fapp%2fconfig.py`, `/..%2f×8etc%2fhostname`, `//etc/hostname`, `/index.html%00`, `/api/nope` đều trả **404 JSON**. `/privacy.html` và `/vault` trả 200 HTML. Trước HF1, URL đầu tiên trả nguyên mã nguồn `config.py` |
| Test có bắt được lỗi cũ không | ✅ một phần, xem S1 | Bản sao `backend/` trong scratchpad, khôi phục route cũ: các test không dùng raw ASGI cho `11 failed, 8 passed` |
| Code `main.py:61-91` | ✅ | `resolve()` cộng `is_relative_to(dist_root)` chặn được `..`, đường dẫn tuyệt đối (`//etc/...`) và symlink ra ngoài. Null byte (`ValueError`) cũng thành 404. Kiểm `".." in parts` là thừa nếu đã có `resolve()`, nhưng giữ lại làm lớp phòng thủ thứ hai thì hợp lý |

## MUST
Không có.

## SHOULD
- **S1. Khi lỗi quay lại, test raw ASGI sẽ treo chứ không fail.** `backend/tests/test_spa_fallback.py:152-153`: `receive()` lần nào cũng trả `http.request`. Khi route trả `FileResponse` (đúng như code cũ làm với `//etc/passwd`), Starlette chạy song song `listen_for_disconnect`. Vòng lặp này gọi `await receive()` mãi, không nhường event loop, nên không bao giờ thoát.
  - Tái hiện: chạy riêng `test_raw_unnormalized_asgi_paths_return_404[//etc/passwd]` trên route cũ, bọc `timeout 15` → `Terminated`. Chạy cả file thì treo quá 120 s.
  - Cách sửa (đã thử trong bản sao): lần đầu trả `http.request`, các lần sau `await asyncio.sleep(3600)` rồi mới trả `http.disconnect`. Khi response stream xong, Starlette tự huỷ task chờ đó.
    ```python
    sent_request = False

    async def receive():
        nonlocal sent_request
        if not sent_request:
            sent_request = True
            return {"type": "http.request", "body": b"", "more_body": False}
        await asyncio.sleep(3600)
        return {"type": "http.disconnect"}
    ```
  - Kết quả sau khi sửa: route cũ → `4 failed, 2 passed` trong 0,51 s, tức fail nhanh thay vì treo; route HF1 → `25 passed`.

## NIT
- **N1.** `docs/reports/HF1.md` chưa có output **fail trước khi sửa** (AGENTS.md, bước 6). Em dán vào sau khi sửa S1, chạy file test trên route cũ trong một bản sao, đừng sửa `main.py` thật.

## Re-review sau bản gia cố (tin 56)
Antigravity chuyển phần phục vụ SPA sang `exception_handler(404)`. Không còn route catch-all `GET /{full_path:path}`. Thêm chặn `\` (`%5c`), chặn symlink `/assets` ra ngoài `dist_root`, và non-GET `/api/*` trả 404 JSON.

| Kiểm | Kết quả |
|---|---|
| `pytest -q` | ✅ `71 passed` |
| **S1** helper `receive()` | ✅ đã sửa đúng cách (`test_spa_fallback.py:153-159`) |
| API 404 thật vẫn giữ `detail` | ✅ `DELETE /api/questions/99999999` (token khách) → `{"detail":"Không tìm thấy câu hỏi"}` 404 |
| Route thật sai method vẫn trả 405 | ✅ `POST /api/health` → 405 |
| `HEAD /vault` / `POST /vault` | ✅ 200 / 404 JSON |
| `/..%5c..%5cbackend%5capp%5cconfig.py` | ✅ 404 JSON |
| `/privacy.html` | ✅ 200 |
| Đã dọn tài khoản khách tạo ra khi kiểm | ✅ `DELETE /api/auth/me` → `{"deleted":true}` |

**N1 vẫn mở**: report chưa có output fail-trước. Không chặn APPROVED; dán vào khi gom commit. Ngoài N1, review đóng: **APPROVED**.
