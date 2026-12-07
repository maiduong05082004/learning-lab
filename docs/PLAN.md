# PLAN — Learning Lab lên Android & iOS

Người giữ kế hoạch: **Claude**. Mỗi phase có chủ (owner), người review chéo (reviewer) và vùng sở hữu (chỉ owner được sửa trong lúc phase chạy).
Phân tích hiện trạng: `docs/reports/P0.md`.

## Tổng quan

| Phase | Nội dung | Owner | Reviewer | Vùng sở hữu | Phụ thuộc |
|---|---|---|---|---|---|
| P0 | Phân tích hiện trạng, quy trình team | Claude | Antigravity | `AGENTS.md`, `docs/` | ✅ xong |
| P1 | Backend production-ready | Antigravity | Claude | `backend/` | ✅ APPROVED |
| P2 | Nền tảng mobile (deps, bảo mật token, Back, bàn phím, EAS) | Claude | Antigravity | `mobile/` | ✅ APPROVED |
| P3 | Xoá tài khoản + chính sách quyền riêng tư | Antigravity | Claude | `backend/`, `web/`, `mobile/src/screens/`, `mobile/src/api/client.ts`, `mobile/src/types/` | ✅ APPROVED |
| P4 | Nhắc ôn tập bằng thông báo cục bộ | Claude | Antigravity | `mobile/App.tsx`, `mobile/package*.json`, `mobile/src/notifications/` | ✅ APPROVED |
| P5a | Chuẩn bị deploy: systemd + Nginx + certbot + backup, tài liệu từng bước (chưa đụng server) | Claude | Antigravity | `deploy/` | ✅ APPROVED (fix round 1: S1, S2, N1–N3; re-review OK) |
| P5b | Deploy thật lên VPS | Claude | Antigravity | `deploy/`, `mobile/eas.json` | P5a + anh Dương chốt VPS/domain + cấp SSH key |
| P6a | Icon, adaptive icon, splash theo design system | Antigravity | Claude | `mobile/assets/`, `mobile/app.json` | ✅ APPROVED (S1 `expo-splash-screen` xong, re-review OK) |
| HF1 | Hotfix path traversal ở route SPA fallback + `/api/*` sai đường dẫn trả 404 JSON | Antigravity | Claude | `backend/app/main.py`, `backend/tests/test_spa_fallback.py` | ✅ APPROVED (S1 đã sửa; N1 dán output fail-trước khi gom commit) |
| P8 | Dọn tài khoản khách bỏ hoang (7 ngày chưa dùng / 90 ngày không hoạt động), timer systemd | Claude | agent độc lập (Antigravity hết token) | `backend/app/guests.py`, `backend/app/database.py`, `deploy/`, privacy | ✅ APPROVED (fix round 1, re-review độc lập) |
| P9 | Nâng cấp tài khoản khách thành tài khoản thật, giữ nguyên tiến độ | Claude | agent độc lập | `backend/`, `web/`, `mobile/` | ✅ APPROVED (fix round 1, re-review độc lập) |
| P10 | Dọn backlog nhỏ: lỗi 422 tiếng Việt, `/register` chạy đua → 409, danh hiệu rỗng khi nâng cấp, `userInterfaceStyle` | Claude | agent độc lập | `backend/`, `mobile/app.json` | ✅ APPROVED (fix round 1 cho 2 NIT, re-review OK) |
| P6b | Build EAS: Android internal test, iOS TestFlight | Antigravity | Claude | `mobile/eas.json`, `mobile/app.json` | P5b + tài khoản Expo / Google Play / Apple |
| P7 | QA trên máy thật + nộp store | Claude | Antigravity | `docs/` | P6 |

Đợt 3: **P5a (Claude) và P6a (Antigravity) song song**, không đụng file của nhau. P5b/P6b chờ anh Dương.

P1 và P2 chạy **song song** ngay (không đụng file của nhau).
Đợt 2: **P3 và P4 song song**. Cả hai cùng ở `mobile/`, nên chia theo file như cột "Vùng sở hữu": P4 lên lịch nhắc từ `App.tsx` (theo `user.reminder_*` sau khi Settings gọi `onUpdated`), không sửa màn Settings; P3 sở hữu màn Settings/Auth (kể cả tách file, review P2 N2). Cần thêm dependency mobile ở P3 → nhắn Claude để tránh xung đột `package.json`.

---

## P1 — Backend production-ready (Antigravity → review: Claude)
Vùng sở hữu: `backend/`.
1. `LEARNING_LAB_ENV=production`: từ chối khởi động nếu `LEARNING_LAB_JWT_SECRET` rỗng/bằng giá trị mặc định hoặc ngắn hơn 32 ký tự; từ chối `CORS_ORIGINS=*`.
2. `decode_access_token`: mọi token lỗi định dạng (ký tự ngoài ASCII — hiện đang ra 500, base64/JSON hỏng, thiếu/sai `sub`, `exp` không phải số) → **401**, không bao giờ 500.
3. Đăng nhập khách: mỗi lần `/api/auth/guest` tạo **tài khoản khách riêng** (có bộ câu hỏi khởi đầu), không dùng chung tài khoản demo. Hai khách không thấy dữ liệu ghi của nhau.
4. Rate limit theo IP cho `/api/auth/login`, `/api/auth/register`, `/api/auth/guest`, `/api/analyze` (in-memory, không thêm dependency hoặc ghi lý do); vượt ngưỡng → 429.
5. Test: mỗi router ít nhất 1 test happy path + 1 test lỗi; test riêng cho mục 1–4.

Tiêu chí: `pytest -q` xanh, số test ≥ 20; chạy server với `LEARNING_LAB_ENV=production` mà không có secret thì thoát với thông báo rõ; web vẫn đăng nhập/ học/ analyze bình thường.

## P2 — Nền tảng mobile (Claude → review: Antigravity)
Vùng sở hữu: `mobile/`.
1. `npx expo install expo-font` + `npx expo install --fix` → `expo-doctor` 18/18 (hiện 16/18: thiếu `expo-font`, lệch `async-storage`, `react-native`).
2. Token lưu bằng `expo-secure-store` trên Android/iOS (web dùng AsyncStorage); tự chuyển token cũ từ AsyncStorage.
3. Nút Back Android: màn con → màn chính của tab; tab khác → tab Learn; ở Learn → thoát như mặc định.
4. Bàn phím không che ô nhập (Auth, Analyze, thêm câu hỏi Vault, Settings) trên iOS và Android.
5. URL server: bản build lấy từ `EXPO_PUBLIC_API_URL`; ô sửa URL server chỉ hiện ở bản dev.
6. `eas.json` với profile `development`, `preview` (APK nội bộ), `production` (AAB + iOS store); `app.json` thêm `android.versionCode`, `ios.buildNumber`.

Tiêu chí: `tsc` xanh; `expo-doctor` 18/18; `npx expo export --platform android --platform ios` bundle thành công; kiểm tra Back/bàn phím trên emulator Android (hoặc ghi ❌ chưa kiểm chứng nếu không có thiết bị).

## P3 — Xoá tài khoản + quyền riêng tư (Antigravity → review: Claude)
Apple (5.1.1(v)) và Google Play đều bắt buộc app có tạo tài khoản phải cho xoá tài khoản ngay trong app.
1. `DELETE /api/auth/me` (yêu cầu nhập lại mật khẩu, khách thì không cần) xoá user + toàn bộ dữ liệu liên quan; test xác nhận không còn hàng nào trỏ tới user.
2. Mobile + web: mục "Xoá tài khoản" trong Settings, hộp xác nhận hai bước, đăng xuất sau khi xoá.
3. Trang chính sách quyền riêng tư tĩnh (`web/public/privacy.html`) nói rõ dữ liệu thu thập, Analyzer gửi nội dung tới Gemini/OpenAI khi bật key; link từ Settings.
4. Đổi nhãn nút "Dùng tài khoản Demo (Laravel Architect)" ở web + mobile thành "Dùng thử không cần đăng ký" (từ P1, `/guest` tạo khách mới; review P1 N1).

## P4 — Nhắc ôn tập (Claude → review: Antigravity)
`expo-notifications`: thông báo cục bộ hằng ngày theo `reminder_time`/`reminder_enabled`; xin quyền đúng lúc (Android 13+, iOS); đổi giờ hoặc tắt nhắc thì lên lịch lại/huỷ; nội dung có số câu đến hạn khi mở app gần nhất.

## P5 — Deploy backend HTTPS (Claude → review: Antigravity)
Cần anh Dương chọn: VPS/host và domain. Bản release Android/iOS **chặn HTTP thường**, nên bắt buộc HTTPS.
Theo cách anh Dương đang vận hành VPS (sheet ghi chú): **Nginx + certbot + systemd** thay cho Docker/Caddy. Vùng sở hữu đổi thành `deploy/`.
`deploy/learning-lab-api.service` (uvicorn không `--reload`, user riêng không phải root, `LEARNING_LAB_ENV=production`, secret qua `EnvironmentFile`), `deploy/nginx-learning-lab.conf` (reverse proxy tới `127.0.0.1:8000`, phục vụ `web/dist`), hướng dẫn certbot, backup SQLite hằng ngày (cron), `/api/health` để giám sát, `deploy/README.md` từng bước.
uvicorn chạy với `--proxy-headers --forwarded-allow-ips=127.0.0.1` để rate limit thấy IP thật của người dùng (review P1 S2); test: hai IP khác nhau qua proxy không chung bucket.
Thêm `EXPO_PUBLIC_API_URL=https://<domain>` và `EXPO_PUBLIC_PRIVACY_URL=https://<domain>/privacy.html` vào profile `preview` và `production` trong `mobile/eas.json` (store bắt buộc URL privacy công khai; review P3 N2).
Không dùng thông tin đăng nhập trong sheet: anh Dương cấp SSH bằng key.

## P6 — Tài nguyên store + build (Antigravity → review: Claude)
Icon 1024², adaptive icon Android, splash theo design system; build `preview` APK cài thử; build `production` AAB lên Google Play Internal testing; iOS lên TestFlight.
Cần từ anh Dương: tài khoản Expo, Google Play Console (phí một lần), Apple Developer Program (phí hằng năm).

## P7 — QA + nộp store (Claude → review: Antigravity)
Checklist chạy trên máy thật cả hai nền tảng (đăng ký/đăng nhập/khách, học flashcard + quiz, analyze, vault, thống kê, nhắc, xoá tài khoản, mất mạng); điền Data safety (Google) và App Privacy (Apple); ảnh chụp màn hình; mô tả store tiếng Việt.

## Bàn giao (07/12/2026, trước khi tắt máy)
- Đã duyệt: P0–P6a, HF1, P8, P9, P10 (P8–P10 do agent độc lập review, xem `docs/reviews/P8-P9.md`, `docs/reviews/P10.md`).
- **Chưa commit gì.** Cần anh Dương gõ duyệt trực tiếp trong Claude Code, và chọn đẩy thẳng `main` hay tạo nhánh rồi mở PR.
- Chờ anh Dương: VPS + domain + public key SSH (P5b); tài khoản Expo / Google Play / Apple (P6b); iPad có hỗ trợ không (`supportsTablet`); có tắt watcher DeepSeek không.
- Antigravity hết token. Claude làm một mình, nhờ agent độc lập review thay.
- Backlog nhỏ còn lại: hộp thoại xác nhận trước khi đăng xuất khỏi tài khoản khách; P6a N2 (nén `splash-icon.png`); bridge Telegram chưa đọc được ảnh/caption;

## Sau phát hành (chưa xếp lịch)
Học offline + đồng bộ lại khi có mạng; Analyzer nhận ảnh/PDF; bảng xếp hạng/streak bạn bè; gói nội dung mới (Docker, Git, System Design); chuyển SQLite sang Postgres khi nhiều người dùng.
