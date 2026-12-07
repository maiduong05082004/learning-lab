# Báo cáo hoàn thành P7-prep — Chuẩn bị tài liệu Store & QA

- **Người thực hiện:** Antigravity
- **Ngày:** 2026-12-07
- **Phạm vi:** Chỉ tạo 3 file tài liệu (`docs/STORE_LISTING.md`, `docs/QA_CHECKLIST.md`, `docs/reports/P7-prep.md`). Không chỉnh sửa bất kỳ file code nào trong `backend/`, `web/`, `mobile/`; không commit/push.

---

## 1. File đã tạo

| File | Nội dung |
|---|---|
| `docs/STORE_LISTING.md` | Tên app, phụ đề iOS, mô tả ngắn Google Play (76/80 ký tự), mô tả dài tiếng Việt, từ khoá, danh mục Education; bảng Google Play Data safety & Apple App Privacy có trỏ `file:dòng` và đối chiếu `web/public/privacy.html`. |
| `docs/QA_CHECKLIST.md` | Checklist kiểm thử trên máy thật Android & iOS gồm 9 nhóm (35 test case sau Fix round 1; bản đầu có 31 case) có **Các bước thực hiện** + **Kết quả mong đợi** theo đúng mục P7 trong `docs/PLAN.md`. |
| `docs/reports/P7-prep.md` | Báo cáo kiểm chứng và đối chiếu tiêu chí hoàn thành P7-prep. |

---

## 2. Kiểm chứng mã nguồn (`file:dòng`) & đối chiếu `web/public/privacy.html`

| Nội dung kiểm chứng | Bằng chứng mã nguồn (`file:dòng`) | Đối chiếu `web/public/privacy.html` | Khớp |
|---|---|---|---|
| Tên app, Bundle ID / Package, Splash, Adaptive Icon, `userInterfaceStyle` | `mobile/app.json:3,5,9,12-23,29-42` (`Learning Lab`, `com.maiduong.learninglab`, `light`, `#bb0003`, `#fff4f4`) | `web/public/privacy.html:7,105` (`Learning Lab`) | ✅ |
| Không quảng cáo, không SDK tracking/analytics bên thứ 3 | `mobile/package.json:13-31` (chỉ có Expo/RN core); `mobile/app.json:14-16` (`ITSAppUsesNonExemptEncryption: false`) | Không đề cập quảng cáo/tracking | ✅ |
| Thu thập thông tin tài khoản (email, username, title, password hash PBKDF2-HMAC-SHA256) | `backend/app/database.py:16-33`; `backend/app/auth.py:35-51`; `backend/app/routers/auth.py:127-157,164-194,251-291` | `web/public/privacy.html:113` | ✅ |
| Tài khoản Khách tách biệt (`guest-*@guest.learninglab.local`) & tự dọn 7 ngày chưa học / 90 ngày không hoạt động | `backend/app/guests.py:17-19,37-81`; `backend/app/routers/auth.py:217-239`; `deploy/README.md:93-102` | `web/public/privacy.html:113` | ✅ |
| Nâng cấp Khách lên tài khoản thật giữ nguyên tiến độ | `backend/app/routers/auth.py:160-194` (`POST /api/auth/upgrade` cập nhật `email`, `username`, `password_hash`, `title` in-place theo `users.id`) | `web/public/privacy.html:113` | ✅ |
| Tiến độ học SM-2, XP, level, streak, huy chương, lịch sử học | `backend/app/database.py:23-31,35-97`; `backend/app/routers/study.py:25-228`; `backend/app/routers/vault.py:97-213` | `web/public/privacy.html:116` | ✅ |
| Ghi chú/code dán vào Analyzer & gửi AI bên thứ 3 khi cấu hình key | `backend/app/database.py:99-108`; `backend/app/routers/analyze.py:21-93`; `backend/app/analyzer.py:291-339`; `backend/app/config.py:23-24` | `web/public/privacy.html:119,125-132` | ✅ |
| Lưu token an toàn (`SecureStore` trên Android/iOS, `localStorage`/AsyncStorage trên web) | `mobile/src/api/tokenStorage.ts:7-38` | `web/public/privacy.html:137` | ✅ |
| Xoá tài khoản ngay trong app (`DELETE /api/auth/me`, 2 bước, sai mật khẩu → 403, sao lưu tối đa 14 ngày) | `backend/app/routers/auth.py:294-321`; `mobile/src/screens/SettingsScreen.tsx:77-92,194-267`; `mobile/App.tsx:152-160`; `deploy/README.md:105` | `web/public/privacy.html:141-153` | ✅ |
| Nhắc ôn tập cục bộ (xin quyền đúng lúc, đổi giờ, tắt nhắc, số câu đến hạn, huỷ khi xoá tài khoản) | `mobile/src/notifications/dailyReminder.ts:27-80`; `mobile/src/notifications/reminderSchedule.ts:9-26`; `mobile/App.tsx:128-160` | `web/public/privacy.html:116` | ✅ |
| Mất mạng / backend tạm dừng (giữ token, hiện thông báo lỗi, không mất tiến độ) | `mobile/src/api/client.ts:34-36`; `mobile/App.tsx:95-105,193-210` | — | ✅ |
| Nút Back Android (màn con → Profile; tab khác → Learn; Learn → thoát app) | `mobile/src/navigation/backNavigation.ts:12-20`; `mobile/App.tsx:114-124` | — | ✅ |

> **Ghi chú đối chiếu file:** Router câu hỏi trong repo nằm tại `backend/app/routers/vault.py` (không có file `backend/app/routers/questions.py`). Ngoài ra, `backend/app/config.py:23-24` và `backend/app/schemas.py:72,109` có khai báo `OPENAI_API_KEY` / `"openai"`, trong khi `backend/app/analyzer.py:291-339` hiện mới gọi `_try_gemini_analyze` và fallback về `builtin-craft-analyzer`.

---

## 3. Bảng tiêu chí hoàn thành P7-prep

| # | Tiêu chí | Trạng thái | Ghi chú |
|---|---|---|---|
| 1 | Đọc đủ toàn bộ file yêu cầu trong `AGENTS.md`, `docs/PLAN.md`, `backend/`, `web/`, `mobile/` | ✅ | Đã đọc và kiểm chứng trực tiếp |
| 2 | Tuyệt đối không sửa bất kỳ file code nào (`backend/`, `web/`, `mobile/`) | ✅ | Chỉ tạo 3 file `.md` trong `docs/` |
| 3 | `docs/STORE_LISTING.md` có mô tả ngắn ≤ 80 ký tự, mô tả dài tiếng Việt, từ khoá, danh mục Education | ✅ | Mô tả ngắn 76 ký tự; phụ đề iOS 29 ký tự |
| 4 | Bảng Google Play Data safety & Apple App Privacy trỏ chính xác `file:dòng` và khớp `web/public/privacy.html` | ✅ | Mọi khẳng định đều có `file:dòng` kiểm chứng |
| 5 | `docs/QA_CHECKLIST.md` đủ 9 nhóm kiểm thử Android + iOS, mỗi dòng có Các bước thực hiện + Kết quả mong đợi | ✅ | 35 test case (9 nhóm) bao phủ đủ P7 + các case Fix round 1 |
| 6 | Không commit / push | ✅ | Chờ anh Dương / Claude review |

---

## Fix round 1

Thực hiện theo đúng [docs/reviews/P7-prep.md](../reviews/P7-prep.md):

| Mã | Hạng mục đã sửa | Nội dung cập nhật | File |
|---|---|---|---|
| **M1** | Bổ sung `Delete account URL` | Thêm `Delete account URL: https://<domain>/privacy.html` (khớp mục 4 `web/public/privacy.html:141-153`) và nêu rõ trường hợp tài khoản khách (`guest-*` không đăng nhập web được, xoá trong app hoặc tự dọn sau 7/90 ngày tại `backend/app/guests.py:18-19,41-81`). | `docs/STORE_LISTING.md` |
| **M2** | Sửa bằng chứng `Encrypted in transit: Yes` | Bỏ khẳng định mơ hồ ở client; đặt câu trả lời `Yes` dựa trên `deploy/README.md:71` (`certbot --nginx` redirect HTTPS) + cấu hình `EXPO_PUBLIC_API_URL=https://<domain>` ở P6b (`deploy/README.md:77-84`), đồng thời cập nhật dẫn chiếu khớp code hiện tại (`mobile/src/api/client.ts:19,22,60-62` và `mobile/src/api/releaseApiUrl.ts:9-17` chặn URL không phải `https://` ở bản release). | `docs/STORE_LISTING.md` |
| **S1** | Sửa cột `Shared` & phạm vi AI | Đặt cột `Chia sẻ (Shared)` của dòng Analyzer thành `Không` (Gemini là service provider xử lý thay), ghi chú câu hỏi mở về `GEMINI_API_KEY` trên production, và sửa mô tả khớp code chỉ gọi Gemini (`backend/app/analyzer.py:291-339`, OpenAI mới chỉ có ở `config.py:24` / `schemas.py:72,109`). | `docs/STORE_LISTING.md` |
| **S2** | Sửa danh mục Google Data safety | Bỏ `In-app search history` (chỉ giữ `Other user-generated content`, nêu rõ query `search` ở `backend/app/routers/vault.py:100,113-116` không lưu DB); chuyển mật khẩu thành ghi chú băm PBKDF2; bổ sung dòng `Personal info → User IDs` (`users.id`, `guest-*`, JWT `sub`). | `docs/STORE_LISTING.md` |
| **S3** | Bổ sung thông tin nộp Store | Thêm mục `4.` gồm bảng câu hỏi IARC / Age Rating, đối tượng mục tiêu `13+`, ghi chú App Review / Play App Access + tài khoản demo (**không** ghi mật khẩu thật vào repo), email/website hỗ trợ và danh sách điểm mở cần anh Dương chốt. | `docs/STORE_LISTING.md` |
| **S4** | Bổ sung test case QA còn thiếu | Thêm `1.6` (đăng xuất tài khoản đã đăng ký), `1.7` (khách bấm đăng xuất — ghi rõ lỗ hổng đã biết chưa có cảnh báo mất dữ liệu), `1.8` (đăng nhập trên máy thứ 2 sau khi nâng cấp Khách thấy đủ tiến độ), và `9.4` + ghi chú thiết bị iPad có điều kiện theo `mobile/app.json:12` (`supportsTablet: true`). | `docs/QA_CHECKLIST.md` |
| **N1** | Sửa số lượng test case trong báo cáo | Đính chính số lượng bản đầu là 31 (không phải 28) và tổng sau Fix round 1 là 35 test case. | `docs/reports/P7-prep.md` |
| **N2** | Chuẩn bị tên dự phòng App Store | Bổ sung tên dự phòng ≤ 30 ký tự: `Learning Lab: PHP & Laravel` (27 ký tự) nếu `"Learning Lab"` bị trùng trên App Store. | `docs/STORE_LISTING.md` |
