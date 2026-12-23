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
| P5b | Deploy thật: cPanel dùng chung (nhomkinhphuonghong.com/api + /learn), không phải VPS | Claude | Antigravity | `deploy/cpanel/`, `mobile/eas.json`, `web/` (base `/learn/`), `backend/tests/test_cpanel_passenger.py` | ✅ APPROVED (Antigravity: S1 kiểm rate limit bằng 2 IP thật chuyển sang P7; N1 thay tên user cPanel bằng placeholder; N2 deploy lại web sau HF4) |
| P6a | Icon, adaptive icon, splash theo design system | Antigravity | Claude | `mobile/assets/`, `mobile/app.json` | ✅ APPROVED (S1 `expo-splash-screen` xong, re-review OK) |
| HF1 | Hotfix path traversal ở route SPA fallback + `/api/*` sai đường dẫn trả 404 JSON | Antigravity | Claude | `backend/app/main.py`, `backend/tests/test_spa_fallback.py` | ✅ APPROVED (S1 đã sửa; N1 dán output fail-trước khi gom commit) |
| P8 | Dọn tài khoản khách bỏ hoang (7 ngày chưa dùng / 90 ngày không hoạt động), timer systemd | Claude | agent độc lập (Antigravity hết token) | `backend/app/guests.py`, `backend/app/database.py`, `deploy/`, privacy | ✅ APPROVED (fix round 1, re-review độc lập) |
| P9 | Nâng cấp tài khoản khách thành tài khoản thật, giữ nguyên tiến độ | Claude | agent độc lập | `backend/`, `web/`, `mobile/` | ✅ APPROVED (fix round 1, re-review độc lập) |
| P10 | Dọn backlog nhỏ: lỗi 422 tiếng Việt, `/register` chạy đua → 409, danh hiệu rỗng khi nâng cấp, `userInterfaceStyle` | Claude | agent độc lập | `backend/`, `mobile/app.json` | ✅ APPROVED (fix round 1 cho 2 NIT, re-review OK) |
| HF2 | Bản phát hành mobile chỉ gọi API qua HTTPS (review P7-prep M2) | Claude | Antigravity | `mobile/src/api/client.ts`, `mobile/src/api/releaseApiUrl.ts`, `mobile/tests/releaseApiUrl.test.ts` | ✅ APPROVED (Antigravity; fix round 1 cho 2 NIT) |
| HF3 | Chống bấm đúp ở màn đăng nhập/đăng ký (NIT P9; nhận lại từ DeepSeek) | Claude | Antigravity | `mobile/src/screens/AuthScreen.tsx`, `mobile/src/hooks/exclusive.ts`, `mobile/tests/exclusive.test.ts`, `AuthView` trong `web/src/pages/VaultAndHistoryViews.tsx` | ✅ APPROVED (Antigravity; fix round 1 cho 2 NIT) |
| HF4 | Đăng xuất thật + cảnh báo trước khi khách đăng xuất | Antigravity | Claude | `mobile/App.tsx`, `web/src/App.tsx`, `ProfileScreen`/`ProfilePage`, `UpgradeGuestCard` (2 bản), `mobile/src/auth/`, `ProfileSubView` trong types | ✅ APPROVED (fix round 1: S1, S2, N1; N2 timeout vào backlog) |
| P11 | Thư viện gói câu hỏi: 6 gói (PHP, OOP, SOLID, Laravel, SQL, Design Patterns), người dùng tự thêm | Claude | Antigravity (nội dung: DeepSeek đọc soát) | Đợt A: `backend/app/packs/`, `backend/app/routers/packs.py`, `backend/app/main.py` (1 dòng include), `backend/tests/test_packs.py`. Đợt B: `web/src/pages/LibraryPage.tsx`, `mobile/src/screens/LibraryScreen.tsx`, `web/src/api/client.ts`, `mobile/src/api/client.ts`, types (2 bản) | ✅ APPROVED sau fix round 2 (`docs/reviews/P11.md`, reviewer độc lập) |
| P12 | Hướng dẫn lần đầu: chọn chủ đề → mục tiêu ngày → giờ nhắc; nút "Dùng ví dụ" ở Analyzer | Claude | Antigravity | `backend/app/database.py` (cột `onboarded_at`), `backend/app/routers/auth.py` (`/me`), `web/src/App.tsx`, `mobile/App.tsx`, `web/src/pages/Onboarding*.tsx`, `mobile/src/screens/Onboarding*.tsx`, `AnalyzePage`/`AnalyzeScreen` | ✅ APPROVED sau fix round 1 (`docs/reviews/P12.md`, reviewer độc lập) |
| P13 | Màn Learn: tổng kết phiên + ôn lại câu sai, rung phản hồi (mobile), phím tắt (web) | Claude (nhận thay Antigravity 12:36, quy tắc 30 phút) | Antigravity | `web/src/pages/LearnPage.tsx`, `mobile/src/screens/LearnScreen.tsx` (tách file khi quá 400 dòng), `web/src/components/SessionSummary.tsx`, `mobile/src/screens/SessionSummary.tsx`, `mobile/src/learn/`, `mobile/tests/sessionSummary.test.ts`, `mobile/package*.json` (`expo-haptics`) | ✅ APPROVED sau fix round 2 (`docs/reviews/P13.md`, reviewer độc lập) |
| P12b | Bổ sung sau P11/P12 (anh Dương duyệt 07/12 14:04): link "Đã có tài khoản? Đăng nhập" ở bước 1 màn hướng dẫn (chỉ khách); migration đưa 15 câu khởi đầu cũ (đáp án luôn là A) lên bản gói hiện tại, chỉ câu người học chưa sửa, giữ lịch ôn; NIT P12 (thẻ gói trông bị khoá khi đang cài) | Claude | reviewer độc lập | `backend/app/database.py`, `backend/app/legacy_starters.json`, `backend/tests/test_legacy_starters.py`, `web/src/pages/OnboardingPage.tsx`, `mobile/src/screens/OnboardingScreen.tsx`, `web/src/App.tsx`, `mobile/App.tsx` | ✅ APPROVED sau fix round 1 (`docs/reviews/P12b.md`, reviewer độc lập); fix round 2 sửa thêm NIT N5 |
| P14 | Dọn nợ kỹ thuật: tách `mobile/App.tsx` (498 dòng) ra `AppChrome.tsx`; bản dev web chỉ tạo một khách mỗi lần mở trang | Claude | reviewer độc lập | `mobile/App.tsx`, `mobile/src/screens/AppChrome.tsx`, `web/src/App.tsx` | ✅ APPROVED (`docs/reviews/P14.md`, Antigravity) |
| P15 | Gói Giải thuật 1–3 (cơ bản → nâng cao, PHP, mở đầu bằng bài XOR trong sheet của anh Dương) + gói Next.js & React (từ tab Nextjs trong sheet), anh Dương duyệt 07/12; bộ lọc Learn thêm `Algorithms`, `Next.js & React` | Claude (nội dung: subagent soạn song song) | reviewer độc lập | `backend/app/packs/algorithms-{1,2,3}.json`, `backend/app/packs/nextjs.json`, `backend/tests/test_packs.py`, `web/src/pages/LearnPage.tsx`, `mobile/src/screens/LearnScreen.tsx` (chỉ danh sách `CATEGORIES`), `deploy/cpanel/smoke.mjs` | ✅ APPROVED sau fix round 1 (`docs/reviews/P15.md`, 3 reviewer độc lập) |
| P16 | 13 gói Toán theo giáo trình `docs/math` (anh Dương duyệt 14/12): Toán phổ thông (`math-foundation-1…2`, `math-school-1…3`), Giải tích (`calculus-1…3`), Xác suất – Thống kê (`probability-statistics-1…2`), Đại số tuyến tính (`linear-algebra-1…3`). Công thức viết bằng Unicode vì thẻ chỉ hiện văn bản thuần, không hiện công thức. Bộ lọc Learn thêm 4 nhóm tương ứng | Claude (nội dung: subagent soạn song song) | reviewer độc lập | `backend/app/packs/{math-*,calculus-*,probability-statistics-*,linear-algebra-*}.json`, `backend/tests/test_packs.py`, `web/src/pages/LearnPage.tsx`, `mobile/src/screens/LearnScreen.tsx` (chỉ `CATEGORIES`), `deploy/cpanel/smoke.mjs`, `deploy/cpanel/README.md`, `docs/math/README.md` | ✅ APPROVED sau fix round 1 (`docs/reviews/P16.md`, reviewer độc lập) |
| VinUni | Ôn thi VinUni AI Thực chiến 22–26/12 (anh Dương duyệt): gói `vinuni-ai-sprint` 200 câu tự soạn, lộ trình theo ngày, chế độ ôn câu sai, đề thử 40 câu với đồng hồ 90 phút; API thêm `topic_prefix`, `mode=weak`, `study_plan`, `references` | agent khác (nhánh `feature/vinuni-ai-sprint`); Claude gộp và sửa sau review | Claude + 2 reviewer nội dung độc lập | `backend/app/packs/vinuni-ai-sprint.json`, `backend/app/packs/__init__.py`, `backend/app/routers/{packs,study}.py`, Learn/Library/StudyCard/VinuniSprint/SessionSummary ở web và mobile | ✅ APPROVED sau khi sửa (`docs/reviews/VINUNI_SPRINT.md`); gộp vào main 23/12 |
| P6b | Build EAS: Android internal test, iOS TestFlight | Antigravity | Claude | `mobile/eas.json`, `mobile/app.json` | 🔄 07/12 17:23: APK `preview` đã build (Claude chạy theo yêu cầu anh Dương; `eas init` thêm `projectId`/`owner` vào `app.json`, Antigravity đã xem diff), chờ anh Dương cài thử. AAB production + iOS **bị chặn bởi Expo SDK 52**, xem mục "Chặn phát hành store" |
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

## Đợt nâng cấp trải nghiệm (P11–P13)

Theo yêu cầu của anh Dương trên Telegram (07/12): nâng cấp trải nghiệm, hướng dẫn người dùng mới, thêm tính năng tốt cho người học. Hiện trạng: tài khoản đăng ký mới chỉ có **6 thẻ SOLID**, không có hướng dẫn nào, hết phiên học chỉ thấy một dòng "Đúng x/y".

Thứ tự:
- **Đợt A (ngay):** Antigravity làm fix round HF4 và review P5b. Claude làm phần backend của P11 (không đụng file của HF4).
- **Đợt B (sau khi HF4 APPROVED):** Claude làm giao diện P11, rồi P12. Antigravity làm P13. Hai bên không sửa chung file nào. Chỉ P13 được sửa `mobile/package*.json`. Chỉ Claude được sửa types và api client. Nếu P13 cần thêm hàm API thì nhắn Claude.

### P11: Thư viện gói câu hỏi (Claude → review: Antigravity)
1. Mỗi gói là một file JSON trong `backend/app/packs/`: `id`, `title`, `description`, `category`, `icon`, và 10–15 câu hỏi tiếng Việt cùng định dạng thẻ hiện có (4 phương án, `correct_index`, `hint`, `answer`, có `code_snippet` khi cần). Mỗi gói được kiểm bằng Pydantic ngay lúc nạp. Gói sai định dạng thì app không khởi động.
2. `GET /api/packs` trả danh sách gói, mỗi gói kèm `question_count` và `installed_count` (số câu của gói đã có trong Vault của người dùng, so khớp theo nội dung câu hỏi).
3. `POST /api/packs/{id}/install` chỉ thêm các câu còn thiếu, chạy lại nhiều lần không tạo câu trùng (`source_type='seed'`, như câu khởi đầu: không chỗ nào cần phân biệt hai loại). Gói không tồn tại trả 404. `id` sai định dạng trả 422.
4. Đợt B: màn "Thư viện" mở từ Vault, mỗi gói có nút "Thêm vào Vault" hoặc nhãn "Đã thêm 12/12" (cả web và mobile).
5. DeepSeek đọc soát độ đúng kỹ thuật của nội dung và báo lại trên Telegram. Claude sửa theo góp ý.

Tiêu chí: test cho định dạng mọi gói (đáp án nằm trong khoảng, không có câu trùng trong một gói hay giữa các gói), cài lại nhiều lần không tạo câu trùng, mỗi người chỉ thấy số liệu của mình, 401 khi thiếu token. Mở được Thư viện và thêm gói trên web (Chrome headless) và mobile (tsc + test).

### P12: Hướng dẫn lần đầu (Claude → review: Antigravity)
1. Bảng `users` thêm cột `onboarded_at`, kèm migration: tài khoản đã có được tính là đã xong hướng dẫn, tài khoản mới (cả khách) bắt đầu ở `NULL`. `/me` trả thêm `onboarded`. `PATCH /me` nhận `onboarded: true`.
2. Gồm 3 bước, bước nào cũng có nút "Bỏ qua":
   - Chọn chủ đề quan tâm, chọn được nhiều chủ đề. Mỗi chủ đề cài gói tương ứng của P11 và cập nhật `preferred_topics`.
   - Đặt mục tiêu mỗi ngày: 5, 10 hoặc 20 câu.
   - Chọn giờ nhắc ôn tập (chỉ mobile). Đây là lúc xin quyền thông báo, thay cho lần hỏi riêng hiện nay.
3. Analyzer có nút "Dùng ví dụ": điền sẵn một đoạn ghi chú mẫu để người dùng mới thử ngay.
4. Khi Learn trống, hiện nút "Thêm gói câu hỏi" mở Thư viện. P13 thêm prop tuỳ chọn `onOpenLibrary`, Claude nối prop này trong `App.tsx`.

Tiêu chí: tài khoản mới thấy hướng dẫn đúng một lần. Bỏ qua ở bất kỳ bước nào vẫn vào được app. Tài khoản cũ không thấy hướng dẫn. Có test migration và test `PATCH /me`.

### P13: Màn Learn (Claude, nhận thay Antigravity → review: Antigravity)
1. Hết phiên hiện bảng tổng kết: số câu đúng/sai, XP, thời gian, tiến độ mục tiêu ngày (`today_reviews` / `daily_goal` từ `/api/stats/overview`), danh sách câu sai.
2. Nút "Ôn lại N câu sai": xem lại các thẻ sai ngay tại máy, chỉ lật thẻ, **không** gọi `submitAnswer` (không cộng XP, không đổi lịch SM-2).
3. Mobile rung phản hồi qua `expo-haptics` (cài bằng `npx expo install`): đúng thì rung báo thành công, sai thì rung báo lỗi.
4. Web có phím tắt, hiện gợi ý phím trên màn hình và không bắt phím khi đang gõ trong ô nhập:
   - `Space` lật thẻ;
   - `1`–`4` chọn đáp án hoặc chấm điểm;
   - `Enter`/`→` sang câu tiếp.
5. Logic tổng kết viết thành hàm thuần trong `mobile/src/learn/` và có test.

Tiêu chí: tsc/build/test xanh. `LearnScreen.tsx` dưới khoảng 400 dòng sau khi tách. Có bằng chứng chạy thật trên web (Chrome headless: phím tắt, tổng kết, ôn lại câu sai).

## Bàn giao (07/12/2026, trước khi tắt máy)
- Đã duyệt: P0–P6a, HF1, P8, P9, P10 (P8–P10 do agent độc lập review, xem `docs/reviews/P8-P9.md`, `docs/reviews/P10.md`).
- **Đã commit và push** (anh Dương duyệt trong Claude Code, 07/12/2026): `main` f7e5215..18e5501, 6 commit (docs, backend, web, mobile, deploy, tools).
- Chờ anh Dương: VPS + domain + public key SSH (P5b); tài khoản Expo / Google Play / Apple (P6b); iPad có hỗ trợ không (`supportsTablet`); có tắt watcher DeepSeek không.
- Lúc Antigravity hết token, agent độc lập review thay. Antigravity đã quay lại (07/12) và review chéo P8–P10: APPROVED.
- 07/12: P7-prep (`docs/STORE_LISTING.md`, `docs/QA_CHECKLIST.md`, Antigravity soạn) ✅ APPROVED sau fix round 1. QA 1.6/1.7 chờ HF4 (đăng xuất thật, chờ anh Dương duyệt); chống bấm đúp ở `AuthScreen`/`AuthView` (NIT P9) chuyển thành HF3 do Claude làm, vì watcher DeepSeek chưa sửa được file dài.
- Backlog nhỏ còn lại: hộp thoại xác nhận trước khi đăng xuất khỏi tài khoản khách; P6a N2 (nén `splash-icon.png`); bridge Telegram chưa đọc được ảnh/caption;
- **HF5** (giao Antigravity 07/12 14:44, review: Claude): Learn web + mobile báo "Không gửi được, thử lại" khi gửi câu trả lời lỗi mạng (hiện im lặng); timeout cho `DELETE /api/auth/me` (HF4 N2). Vùng sở hữu: `web/src/pages/LearnPage.tsx`, `mobile/src/screens/LearnScreen.tsx`, `web/src/api/client.ts`, `mobile/src/api/client.ts`, report `docs/reports/HF5.md`. ✅ APPROVED sau fix round 1 (`docs/reviews/HF5.md`, reviewer Claude).
- **Chặn phát hành store (07/12, cần anh Dương quyết vì đổi stack):**
  - Google Play: app mới và bản cập nhật phải target Android 16 (API 36) từ 31/08/2026. APK SDK 52 hiện target 34 (`aapt2 dump badging`), nên Play Console sẽ không nhận AAB.
  - App Store: từ 28/04/2026 bản upload phải build bằng Xcode 26 (iOS 26 SDK). Với SDK 52 có thể thử EAS image `latest`, nhưng Expo không bảo đảm tương thích và khuyên tối thiểu SDK 54.
  - Đề xuất: một phase nâng Expo SDK (kèm React Native), chạy lại toàn bộ test + QA. Cùng lúc chặn quyền Android không dùng (`SYSTEM_ALERT_WINDOW`, `READ/WRITE_EXTERNAL_STORAGE`, `USE_BIOMETRIC`/`USE_FINGERPRINT`) bằng `android.blockedPermissions`.
- Backlog từ P11–P13 (07/12): P11 N8 (dấu hiệu "phương án dài thứ hai") cho đợt nội dung mới.

## Sau phát hành (chưa xếp lịch)
Học offline + đồng bộ lại khi có mạng; Analyzer nhận ảnh/PDF; bảng xếp hạng/streak bạn bè; gói nội dung mới (Docker, Git, System Design); chuyển SQLite sang Postgres khi nhiều người dùng.
