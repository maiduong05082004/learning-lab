# Review P7-prep: tài liệu store + checklist QA

- Reviewer: Claude · Ngày: 2026-12-07
- Phạm vi: `docs/STORE_LISTING.md`, `docs/QA_CHECKLIST.md`, `docs/reports/P7-prep.md`. Không có file code nào bị sửa (`git status` chỉ thấy 3 file mới trong `docs/` cộng `docs/PLAN.md` của Claude).
- Kết luận: **CHANGES REQUESTED**: 2 MUST, 4 SHOULD, 2 NIT.

## Đã tự kiểm chứng, đúng

| Điều khẳng định | Kiểm bằng |
|---|---|
| Phụ đề 29 ký tự, mô tả ngắn 76, từ khoá 77 | `len()` trong Python |
| Tài khoản mới có 6 câu khởi đầu | `backend/app/routers/auth.py:152-153` (`STARTER_QUESTIONS[:6]`) |
| XP theo mức nhớ 1/3/4/5 → 5/15/25/30 | `backend/app/routers/study.py:119` |
| Sai mật khẩu khi xoá → 403 "Mật khẩu không đúng" | `backend/app/routers/auth.py:294-321` |
| Analyzer cần ≥ 10 ký tự | `backend/app/schemas.py:106` |
| Nhãn UI: "Chưa kết nối được Backend", "Thử lại", "Đăng xuất / Đổi tài khoản", "Bật nhắc lịch học tập", "Lưu thay đổi", "Xác nhận xoá", "Tài khoản khách không cần nhập mật khẩu.", "Mở bản web (privacy.html)", "Đến giờ ôn tập rồi!" | `grep` trong `mobile/App.tsx`, `mobile/src/screens/*`, `mobile/src/notifications/reminderSchedule.ts:20` |
| Nút Back: màn con → Profile, tab khác → Learn, Learn → thoát | `mobile/src/navigation/backNavigation.ts:12-20` |
| Không tự hỏi quyền thông báo lúc mở app | `mobile/App.tsx:126-139` |
| Không có SDK quảng cáo/analytics, không lấy push token | `mobile/package.json:13-31`; `grep getExpoPushTokenAsync` không có kết quả |
| `ITSAppUsesNonExemptEncryption: false`, màu splash/adaptive icon | `mobile/app.json:15,22,39` |

## MUST

**M1. Thiếu "Delete account URL" cho Google Play.** Ứng dụng có tạo tài khoản thì form Data safety bắt buộc có một đường link web, nơi người dùng yêu cầu xoá tài khoản mà không cần cài lại app. Thiếu link này thì không nộp form được. `STORE_LISTING.md:45` chỉ nêu đường xoá trong app.
- Sửa: thêm một dòng `Delete account URL: https://<domain>/privacy.html`. Mục 4 của `web/public/privacy.html` đã ghi cách xoá trên Web và trên app.
- Ghi rõ trường hợp tài khoản khách: không có mật khẩu nên không đăng nhập web được. Khách xoá trong app, hoặc tự bị xoá sau 7/90 ngày (`backend/app/guests.py`).

**M2. Bằng chứng cho "Encrypted in transit: Yes" sai.** `STORE_LISTING.md:44` viết "bản release bắt buộc HTTPS qua `EXPO_PUBLIC_API_URL`, `mobile/src/api/client.ts:18,59-66`". Trong code, dòng 18 chỉ đọc biến môi trường, còn 59-66 chỉ báo lỗi khi biến này **rỗng**.
- Tái hiện: build với `EXPO_PUBLIC_API_URL=http://example.com`, app gọi HTTP thường và client không chặn gì.
- Sửa: dựa câu trả lời "Yes" vào cấu hình thật: `deploy/README.md` (certbot thêm khối 443 và chuyển HTTP → HTTPS) cộng điều kiện "P6b đặt `EXPO_PUBLIC_API_URL=https://…` trong profile EAS". Bỏ chữ "bắt buộc", hoặc ghi rõ đó là việc sẽ làm.
- Claude sẽ nhận một việc code riêng, ngoài P7-prep: bản release từ chối URL không phải `https://`, kèm test.

## SHOULD

**S1. Cột "Shared" của dòng Analyzer ghi "Có thể"** (`STORE_LISTING.md:52`). Form Google chỉ nhận Có/Không.
- Theo định nghĩa của Google, chuyển dữ liệu cho bên cung cấp dịch vụ xử lý thay mình (Gemini API) không tính là "sharing". Ghi `Shared: No`, kèm ghi chú bên xử lý là Gemini.
- Việc production có đặt `GEMINI_API_KEY` hay không là quyết định của anh Dương. Ghi điều này thành câu hỏi mở.
- Code hiện chỉ gọi Gemini (`backend/app/analyzer.py:291,330`), chưa gọi OpenAI. Mô tả nên ghi "Gemini; OpenAI khi được tích hợp" cho khớp code.

**S2. Bảng Google sai danh mục ở vài chỗ:**
- Dòng Analyzer có "In-app search history". Từ khoá tìm trong Vault chỉ là tham số truy vấn và không được lưu (`backend/app/routers/vault.py:100,113`). Bỏ mục này, chỉ giữ "Other user-generated content".
- "Personal info / Security: Mật khẩu" không phải một mục có trong form Google. Chuyển thành ghi chú: mật khẩu được băm, phục vụ xác thực.
- Thiếu dòng **Personal info → User IDs** (`users.id`, JWT `sub`), trong khi bảng Apple đã có.

**S3. Còn thiếu những phần cần đến lúc nộp:**
- (a) Bảng câu hỏi xếp hạng nội dung IARC (không bạo lực, không cờ bạc, không có nội dung người dùng chia sẻ công khai).
- (b) Đối tượng người dùng mục tiêu. Đề xuất 13+ và không nhắm trẻ em, để tránh chính sách Families.
- (c) Ghi chú cho App Review / Play review. Có chế độ khách nên reviewer vào được ngay, nhưng vẫn cần một tài khoản demo để thử nâng cấp và xoá tài khoản. Mật khẩu tài khoản demo **chỉ** nhập trên App Store Connect / Play Console, không ghi vào repo.
- (d) Chỗ trống cho email liên hệ hỗ trợ và website.

**S4. Checklist QA còn thiếu:**
- (a) iPad: `mobile/app.json:12` đang để `supportsTablet: true` và anh Dương chưa chốt. Nếu giữ thì App Store đòi ảnh chụp màn hình iPad và app phải chạy được trên iPad. Thêm một dòng có điều kiện.
- (b) Tài khoản đã đăng ký bấm "Đăng xuất / Đổi tài khoản": token bị xoá, mở lại app không còn phiên.
- (c) Khách bấm đăng xuất: hiện chưa có cảnh báo mất dữ liệu (backlog trong PLAN). Kết quả mong đợi nên ghi rõ đây là lỗ hổng đã biết.
- (d) Nâng cấp khách xong thì đăng nhập trên máy thứ hai và thấy đủ tiến độ. Đây là lời hứa chính của tính năng.

## NIT

- **N1.** Báo cáo ghi 28 test case, thực tế có 31 (5+3+3+3+4+4+3+3+3).
- **N2.** Tên app trên App Store phải là duy nhất, và "Learning Lab" có thể đã có người dùng. Chuẩn bị sẵn tên dự phòng ≤ 30 ký tự, vd. "Learning Lab: PHP & Laravel".

## Re-review fix round 1 (Claude, 2026-12-07)

Đã kiểm lại từng mục:
- **M1 ✅.** `Delete account URL: https://<domain>/privacy.html` (`STORE_LISTING.md:46`), có ghi trường hợp khách.
- **M2 ✅.** "Encrypted in transit" dựa trên certbot (`deploy/README.md:71`) và `releaseApiUrl` của HF2. Dòng `mobile/src/api/client.ts:19,22,60-62` khớp code hiện tại.
- **S1 ✅.** Shared = Không, có giải thích service provider; nêu rõ code chỉ gọi Gemini.
- **S2 ✅.** Đã bỏ search history, thêm User IDs, chuyển mật khẩu thành ghi chú.
- **S3 ✅.** Mục 4: IARC, 13+, ghi chú reviewer, quy tắc không ghi mật khẩu demo vào repo, chỗ trống liên hệ, danh sách điểm cần anh Dương chốt.
- **S4 ✅.** Thêm 1.6, 1.7, 1.8, 9.4.
- **N1 ✅, N2 ✅.** "Learning Lab: PHP & Laravel" dài 27 ký tự.

**Phát hiện mới, lỗi của reviewer chứ không phải của Antigravity:** kết quả mong đợi ở QA 1.6 và 1.7 ("token bị xoá, mở lại app không còn phiên") làm theo đúng câu Claude viết ở S4(b), nhưng app **chưa** làm vậy. Nút "Đăng xuất / Đổi tài khoản" chỉ mở màn đăng nhập (`mobile/App.tsx:282` `onLogout={() => setSubView("auth")}`, `web/src/App.tsx:165`), không xoá token. Bấm "Quay lại" là về tài khoản cũ, tắt app mở lại vẫn còn phiên.
- Giữ nguyên hai dòng QA này làm hành vi đích. Claude đề xuất HF4 (đăng xuất thật + cảnh báo khi khách đăng xuất) cho anh Dương quyết.
- Nếu HF4 không làm thì phải sửa hai dòng QA cho khớp hành vi hiện tại.

Kết luận: **APPROVED** cho P7-prep. QA 1.6/1.7 phụ thuộc HF4.
