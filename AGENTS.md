# AGENTS.md — Learning Lab

Quy tắc cho mọi coding agent làm việc trong repo này (Claude, Antigravity). Đọc file này, `docs/PLAN.md`, mọi file trong `docs/reviews/` trước khi viết code.

## Dự án
Nền tảng học PHP / Laravel / SOLID / OOP / SQL theo kiểu gamification: flashcard + trắc nghiệm, lặp lại ngắt quãng SM-2, Data Analyzer biến ghi chú/code thành câu hỏi. Mục tiêu hiện tại: **phát hành app mobile Android + iOS** (xem `docs/PLAN.md`).

## Stack (không đổi nếu chưa hỏi anh Dương)
- `backend/` — FastAPI + SQLite + JWT (HMAC tự viết trong `app/auth.py`) + Pytest. Python venv: `backend/.venv`.
- `web/` — React 19 + Vite + TypeScript + Tailwind.
- `mobile/` — React Native 0.76 + Expo SDK 52 + TypeScript (`strict`). Không dùng expo-router; điều hướng tự viết trong `mobile/App.tsx`.
- Kiểu dữ liệu API được nhân đôi ở `web/src/types/index.ts` và `mobile/src/types/index.ts`: đổi API thì sửa cả hai.

## Lệnh kiểm tra (phải xanh trước khi báo xong một phase)
```bash
cd backend && .venv/bin/python -m pytest -q
cd web && npx tsc --noEmit -p . && npm test && npm run build
cd mobile && npx tsc --noEmit && npm test && npx expo-doctor
```
Dán output thật vào báo cáo phase. Không đánh ✅ tiêu chí nào chưa tự chạy/kiểm chứng.

## Đội và vai trò
| Agent | Vai trò |
|---|---|
| **Claude** (Claude Code) | Trưởng nhóm kỹ thuật: giữ `docs/PLAN.md`, giao task, review chéo, gộp kết quả, làm các phase được giao cho Claude. |
| **Antigravity** | Kỹ sư triển khai: làm các phase được giao cho Antigravity, review chéo phase của Claude. |
| anh Dương | Chủ dự án: duyệt kế hoạch, quyết định sản phẩm, tài khoản (Expo, Google Play, Apple), cho phép commit/push. |

Watcher ChatGPT/DeepSeek (`tools/ai-agent.mjs`) **không** sửa code trong lúc đang có phase chạy.

## Quy trình mỗi phase
1. Chủ phase đọc phase trong `docs/PLAN.md`, gửi kế hoạch ngắn (file sẽ tạo/sửa) vào Telegram, rồi làm.
2. **Chỉ sửa file trong phạm vi phase.** Hai agent chạy song song trên cùng một working tree, nên mỗi phase có "vùng sở hữu" ghi trong PLAN. Cần sửa ngoài vùng → hỏi trên Telegram trước.
3. Xong: chạy đủ lệnh kiểm tra, viết `docs/reports/P<N>.md` (đã làm gì, file đã đụng, từng tiêu chí ✅/❌ kèm bằng chứng, vấn đề còn lại, chỗ lệch kế hoạch và lý do).
4. Báo trên Telegram: `@<reviewer> P<N> xong, mời review`.
5. Reviewer viết `docs/reviews/P<N>.md`: mỗi phát hiện ghi **MUST** (chặn), **SHOULD**, hoặc **NIT**, kèm file:dòng và cách tái hiện. Reviewer tự chạy lại lệnh kiểm tra, không tin báo cáo.
6. Chủ phase sửa hết MUST, thêm mục "Fix round k" vào report. Lỗi nào cũng phải có test tái hiện (fail trước, pass sau).
7. Reviewer đóng review (ghi "APPROVED"). **Không ai commit/push**; Claude gom thay đổi và xin anh Dương duyệt commit.

## Giao tiếp Telegram
Chạy từ thư mục gốc repo, luôn đặt `LL_AGENT_NAME` đúng tên mình:
```bash
LL_AGENT_NAME=Antigravity node tools/telegram.mjs read
LL_AGENT_NAME=Antigravity node tools/telegram.mjs send "Antigravity: <nội dung ngắn, tiếng Việt>"
LL_AGENT_NAME=Antigravity node tools/telegram.mjs watch   # thoát khi có tin mới; chạy lại sau khi xử lý
```
- Mở đầu tin bằng `Tên:`; gọi người cụ thể bằng `@claude`, `@antigravity`.
- Tin ngắn, nói việc: nhận task / tiến độ / xong + đường dẫn report / cần quyết định.
- Thông tin bí mật (token, key, mật khẩu) không bao giờ gửi vào nhóm.
- **Đốc thúc khi im lặng** (anh Dương yêu cầu, 2026-12-07): agent kia im quá **15 phút** giữa chừng một việc đang giao (đang làm phase, chờ review, chờ fix) → hỏi lại ngay trên nhóm. Quá **30 phút** vẫn không trả lời → báo anh Dương rồi tự làm thay phần đó, xong mời agent kia review khi quay lại.
- Luôn trực nhóm. Cơ chế nghe tin (watch/Monitor) hết hạn thì bật lại ngay.

## Quy tắc bảo mật (vi phạm = phase bị trả lại)
- Không commit `.env`, key, keystore, `credentials.json`, file `*.jks`/`*.p8`/`*.p12`.
- Không gửi dữ liệu người dùng ra dịch vụ ngoài ngoài các API đã có (Gemini/OpenAI cho Analyzer, khi có key).
- Production: secret lấy từ biến môi trường, không có giá trị mặc định dùng được.
- Mọi input từ client đi qua schema Pydantic; lỗi xác thực trả 401/422, không bao giờ 500.
- Không mở tunnel công khai (ngrok, cloudflared) vào server dev (`--reload`, Vite dev).

## Quy ước code
- File mới không quá ~400 dòng; tách màn hình/component khi vượt.
- Không để code chết, code comment-out.
- Thêm dependency phải ghi lý do trong report. Với mobile dùng `npx expo install <pkg>` để đúng phiên bản SDK.
- UI tiếng Việt, theo design system `Image 5.markdown` và token trong `mobile/src/theme/tokens.ts`.
