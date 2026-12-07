# Tài liệu phát hành Store — Learning Lab

Tài liệu chuẩn bị nội dung niêm yết (Store Listing), Google Play Data safety và Apple App Privacy cho **Learning Lab**, đối chiếu trực tiếp từ mã nguồn thực tế và [privacy.html](../web/public/privacy.html).

---

## 1. Thông tin cơ bản & Mô tả Store (Tiếng Việt)

| Trường | Giá trị | Ghi chú / Nguồn |
|---|---|---|
| **Tên ứng dụng (App Name)** | `Learning Lab` | Khớp `expo.name` tại `mobile/app.json:3`. Tên dự phòng nếu bị trùng trên App Store (≤ 30 ký tự): `Learning Lab: PHP & Laravel` (27 ký tự) |
| **Bundle ID / Package** | `com.maiduong.learninglab` | `mobile/app.json:13` (iOS), `mobile/app.json:19` (Android) |
| **Phiên bản** | `1.0.0` | `mobile/app.json:5` |
| **Danh mục (Category)** | `Education` (Giáo dục) | Google Play: Education · App Store: Education |
| **Phụ đề App Store (≤ 30 ký tự)** | `Học PHP, Laravel, SOLID & SQL` | 29 ký tự |
| **Mô tả ngắn Google Play (≤ 80 ký tự)** | `Học PHP, Laravel, SOLID & SQL qua flashcard SM-2, quiz và AI phân tích code.` | 76 ký tự |
| **Từ khoá (Keywords, ≤ 100 ký tự cho App Store)** | `PHP,Laravel,SOLID,OOP,SQL,flashcard,SM-2,lập trình,backend,ôn tập,trắc nghiệm` | 77 ký tự |
| **URL Chính sách quyền riêng tư** | `https://nhomkinhphuonghong.com/learn/privacy.html` | Phục vụ từ `web/public/privacy.html`, cấu hình qua `EXPO_PUBLIC_PRIVACY_URL` (`mobile/src/screens/SettingsScreen.tsx:24,311-320`) |

### Mô tả dài (Google Play & Apple App Store)

```text
Learning Lab — Ứng dụng học và ôn tập kiến thức PHP, Laravel, SOLID, OOP & SQL theo phương pháp lặp lại ngắt quãng (SM-2) kết hợp gamification.

TÍNH NĂNG CHÍNH:
• Dùng thử ngay không cần đăng ký: Mở app là học được ngay với tài khoản Khách tách biệt dữ liệu. Khi muốn đồng bộ lâu dài, bạn có thể nâng cấp lên tài khoản chính thức mà vẫn giữ nguyên toàn bộ tiến độ và kho câu hỏi.
• Flashcard & Trắc nghiệm thông minh (SM-2): Thuật toán lặp lại ngắt quãng tự động tính thời điểm ôn tập tối ưu cho từng câu hỏi (Lại / Khó / Tốt / Dễ).
• Data Analyzer biến ghi chú thành câu hỏi: Dán ghi chú kỹ thuật hoặc đoạn mã PHP/Laravel để tự động trích xuất thẻ học và câu hỏi trắc nghiệm, lưu trực tiếp vào Kho kiến thức (Knowledge Vault).
• Kho kiến thức cá nhân (Vault): Tìm kiếm, lọc theo chuyên đề (PHP Basics, Laravel Advanced, SOLID Principles, SQL...), tự thêm hoặc chỉnh sửa câu hỏi của riêng bạn.
• Gamification & Thống kê: Tích luỹ XP, lên cấp, giữ chuỗi ngày học (streak), mở khoá huy chương và theo dõi lịch sử phiên học.
• Nhắc ôn tập hằng ngày: Thông báo cục bộ nhắc đúng giờ bạn chọn kèm số câu hỏi đang đến hạn ôn tập.

QUYỀN RIÊNG TƯ & KIỂM SOÁT DỮ LIỆU:
• Không quảng cáo, không SDK theo dõi hành vi bên thứ ba.
• Hỗ trợ xoá vĩnh viễn tài khoản và toàn bộ dữ liệu học tập ngay trong ứng dụng (Profile → Cài đặt → Xoá tài khoản).
```

---

## 2. Google Play — Data safety

> **Lưu ý khai báo chung trên Google Play Console:**
> - **Does your app collect or share any of the required user data types?** → **Yes** (thu thập dữ liệu để vận hành tài khoản và đồng bộ tiến độ học; **không** bán hay chia sẻ dữ liệu cho mục đích quảng cáo/tracking).
> - **Is all of the user data collected by your app encrypted in transit?** → **Yes**. Server thật (P5b, 07/12/2026) chỉ phục vụ qua HTTPS: chứng chỉ AutoSSL cho `nhomkinhphuonghong.com` và `www` (kiểm bằng `openssl s_client`, hạn tới 03/02/2027), `public_html/.htaccess` chuyển mọi request HTTP sang HTTPS (301). Bản build lấy `EXPO_PUBLIC_API_URL=https://nhomkinhphuonghong.com` từ `mobile/eas.json`, và bản phát hành từ chối mọi URL không phải `https://` (`mobile/src/api/releaseApiUrl.ts`, HF2).
> - **Do you provide a way for users to request that their data is deleted?** → **Yes** (xoá trực tiếp trong app qua `DELETE /api/auth/me` tại `Profile → Cài đặt → Xoá tài khoản`, khớp `web/public/privacy.html:141-153`).
> - **Delete account URL:** `https://nhomkinhphuonghong.com/learn/privacy.html` (mục 4 của `web/public/privacy.html:141-153` hướng dẫn xoá tài khoản trên Web và trong ứng dụng Mobile mà không cần cài lại app). **Trường hợp tài khoản khách (`guest-*`):** không có mật khẩu nên không đăng nhập bản Web được; người dùng khách xoá trực tiếp trong app (`Profile → Cài đặt → Xoá tài khoản`, không cần nhập mật khẩu) hoặc tài khoản tự bị xoá sau **7 ngày** (nếu chưa học lần nào) / **90 ngày** (nếu không hoạt động) theo `backend/app/guests.py:18-19,41-81`.

| Danh mục Google Play | Loại dữ liệu | Thu thập (Collected) | Chia sẻ (Shared) | Bắt buộc / Tuỳ chọn | Mục đích sử dụng | Bằng chứng mã nguồn (`file:dòng`) & đối chiếu `privacy.html` |
|---|---|---|---|---|---|---|
| **Personal info** | **Name** (Tên hiển thị, danh hiệu) | Có | Không | Bắt buộc (mặc định `"Khách"` / `"Laravel Learner"` cho khách; tự nhập khi đăng ký/nâng cấp) | App functionality, Account management | `backend/app/database.py:19-20`; `backend/app/routers/auth.py:143-146,175-180,223-232,261-266`; `web/public/privacy.html:113` |
| **Personal info** | **Email address** | Có | Không | Bắt buộc với tài khoản đăng ký; hệ thống tạo email ẩn danh `guest-*@guest.learninglab.local` cho khách | App functionality, Account management | `backend/app/database.py:18`; `backend/app/guests.py:17,37-38`; `backend/app/routers/auth.py:129-146,172-186,220`; `web/public/privacy.html:113` |
| **Personal info** | **User IDs** (ID nội bộ `users.id`, mã khách `guest-*`, JWT `sub`) | Có | Không | Bắt buộc (tự động cấp cho mọi tài khoản) | App functionality, Account management | `backend/app/database.py:17`; `backend/app/auth.py:58-65`; `backend/app/guests.py:17,24-34`; `web/public/privacy.html:113` |
| **App activity** | **Other user-generated content** (Ghi chú & đoạn mã dán vào Analyzer; câu hỏi tự tạo trong Vault) | Có | **Không** *(Google Gemini đóng vai trò bên cung cấp dịch vụ xử lý thay mặt ứng dụng — service provider — nên không tính là "sharing" theo định nghĩa Google Play)* | Tuỳ chọn (chỉ khi người dùng dùng Analyzer / tạo câu hỏi) | App functionality | `backend/app/database.py:35-58,99-108`; `backend/app/routers/analyze.py:21-52`; `backend/app/analyzer.py:291-339`; `backend/app/config.py:23-24`; `backend/app/schemas.py:72,109`; `web/public/privacy.html:119,125-132` *(chỉ gửi khi bật `GEMINI_API_KEY`; code hiện chưa gọi OpenAI; không gửi email/mật khẩu tới AI; từ khoá tìm kiếm Vault tại `backend/app/routers/vault.py:100,113-116` không lưu DB)* |
| **App activity** | **App interactions / Progress** (Tiến độ SM-2, kết quả trả lời, XP, cấp độ, streak, huy chương, lịch sử phiên học, giờ nhắc) | Có | Không | Bắt buộc để đồng bộ tiến độ học | App functionality, Personalization | `backend/app/database.py:23-31,49-55,63-97`; `backend/app/routers/study.py:87-228`; `backend/app/routers/auth.py:270-285`; `web/public/privacy.html:116` |
| **Financial info / Location / Contacts / Health / Photos / Device IDs** | Không thu thập | Không | Không | — | — | `mobile/package.json:13-31` (không có SDK quảng cáo/analytics/tracking bên thứ ba); `backend/app/database.py:16-112` (schema chỉ gồm `users`, `questions`, `study_sessions`, `study_logs`, `user_badges`, `analysis_history`) |

> **Ghi chú thêm cho Data safety:**
> - **Mật khẩu:** Form Data safety của Google Play không có mục riêng cho mật khẩu. Mật khẩu của tài khoản đăng ký được băm bằng PBKDF2-HMAC-SHA256 (`backend/app/auth.py:35-51`, `backend/app/database.py:21`, `backend/app/routers/auth.py:146,176,230,302-312`, `web/public/privacy.html:113`) và chỉ phục vụ xác thực.
> - **Câu hỏi mở về AI trên production:** Việc môi trường production có đặt `GEMINI_API_KEY` hay chạy hoàn toàn bằng bộ phân tích `builtin` trên máy chủ là quyết định vận hành của anh Dương trước khi nộp store.

### Lưu giữ & Xoá dữ liệu (Data retention & deletion)

- **Xoá tài khoản trong app:** `DELETE /api/auth/me` (`backend/app/routers/auth.py:294-321`) xoá ngay lập tức bản ghi trong `study_logs`, `study_sessions`, `user_badges`, `analysis_history`, `questions` và `users` (`mobile/src/screens/SettingsScreen.tsx:77-92,194-267`, `web/public/privacy.html:141-153`).
- **Tự động dọn tài khoản khách bỏ hoang:** `backend/app/guests.py:18-19,41-81` xoá tài khoản khách chưa học lần nào sau **7 ngày**, hoặc không hoạt động sau **90 ngày** (`deploy/README.md:93-102`, `web/public/privacy.html:113`).
- **Bản sao lưu máy chủ:** Sao lưu SQLite tự động hằng ngày giữ tối đa **14 ngày** rồi tự xoá (`deploy/README.md:105`, `web/public/privacy.html:150`).
- **Lưu trữ cục bộ trên thiết bị:** JWT token lưu trong `SecureStore` trên Android/iOS (`mobile/src/api/tokenStorage.ts:8-38`, `web/public/privacy.html:137`).

---

## 3. Apple App Store — App Privacy

> **Lưu ý khai báo chung trên App Store Connect:**
> - **Data Used to Track You:** **None** (không dùng IDFA, không quảng cáo, không SDK theo dõi bên thứ ba — kiểm chứng tại `mobile/package.json:13-31`).
> - **Export Compliance (`ITSAppUsesNonExemptEncryption`):** `false` (`mobile/app.json:15`).
> - **Account Deletion (Guideline 5.1.1(v)):** Đáp ứng đầy đủ ngay trong ứng dụng (`Profile → Cài đặt → Xoá tài khoản`, `mobile/src/screens/SettingsScreen.tsx:194-267`, `backend/app/routers/auth.py:294-321`).

| Hạng mục Apple App Privacy | Loại dữ liệu (Data Type) | Linked to User | Used for Tracking | Mục đích (Purpose) | Bằng chứng mã nguồn (`file:dòng`) & đối chiếu `privacy.html` |
|---|---|---|---|---|---|
| **Contact Info** | **Email Address** | Có (Linked to User) | Không | App Functionality | `backend/app/database.py:18`; `backend/app/routers/auth.py:129-146,172-186`; `web/public/privacy.html:113` |
| **Contact Info** | **Name** (Tên hiển thị / danh hiệu) | Có (Linked to User) | Không | App Functionality | `backend/app/database.py:19-20`; `backend/app/routers/auth.py:146,176,261-266`; `web/public/privacy.html:113` |
| **User Content** | **Other User Content** (Ghi chú/code dán vào Analyzer; câu hỏi tự tạo trong Vault) | Có (Linked to User) | Không | App Functionality | `backend/app/database.py:35-58,99-108`; `backend/app/routers/analyze.py:21-52`; `backend/app/routers/vault.py:141-162`; `web/public/privacy.html:116,119,125-132` |
| **Identifiers** | **User ID** (ID nội bộ `users.id` và mã khách `guest-*` trong DB/JWT `sub`) | Có (Linked to User) | Không | App Functionality | `backend/app/database.py:17`; `backend/app/auth.py:58-65`; `backend/app/guests.py:17,24-34`; `web/public/privacy.html:113` |
| **Usage Data** | **Product Interaction / Other Usage Data** (Lịch sử phiên học, tiến độ SM-2, XP, level, streak, huy chương, cấu hình nhắc học) | Có (Linked to User) | Không | App Functionality | `backend/app/database.py:23-31,63-97`; `backend/app/routers/study.py:87-228`; `web/public/privacy.html:116` |
| **Diagnostics / Location / Financial / Health / Sensitive Info / Contacts / Browsing** | Không thu thập | — | — | — | `mobile/package.json:13-31`; `mobile/app.json:14-16` (không khai báo quyền Location/Contacts/Camera/Photo/ATT) |

### Ghi chú về AI bên thứ ba (Analyzer)

- Mặc định hệ thống dùng bộ phân tích tích hợp `builtin` chạy trực tiếp trên máy chủ Learning Lab (`backend/app/analyzer.py:328,341-384`, `web/public/privacy.html:127`).
- Code hiện tại chỉ gọi **Google Gemini** (`_try_gemini_analyze` tại `backend/app/analyzer.py:291-339`) khi máy chủ cấu hình `GEMINI_API_KEY` (`backend/app/config.py:23`); **OpenAI** chưa được tích hợp gọi trong `analyzer.py` (mới có khai báo `OPENAI_API_KEY` tại `backend/app/config.py:24` và `"openai"` tại `backend/app/schemas.py:72,109`, sẽ áp dụng khi được tích hợp). Khi gửi tới AI bên thứ ba, hệ thống chỉ gửi nội dung văn bản/code người dùng dán vào Analyzer để tạo câu hỏi; **không gửi** email, mật khẩu hay thông tin định danh tài khoản (`web/public/privacy.html:130`).

---

## 4. Thông tin bổ sung khi nộp Store (IARC, Đối tượng, App Review & Liên hệ)

### 4.1. Xếp hạng nội dung (IARC — Google Play & App Store Age Rating)

| Tiêu chí câu hỏi IARC / Age Rating | Câu trả lời | Ghi chú |
|---|---|---|
| Bạo lực / Máu me / Kinh dị | **Không** | Nội dung học lập trình PHP, Laravel, SOLID, OOP, SQL |
| Nội dung tình dục / Khoả thân | **Không** | — |
| Ngôn từ thô tục / Nhạy cảm | **Không** | — |
| Cờ bạc / Rượu bia / Thuốc lá / Chất kích thích | **Không** | — |
| Nội dung do người dùng tạo và **chia sẻ công khai** cho người dùng khác | **Không** | Câu hỏi Vault và dữ liệu Analyzer chỉ lưu riêng theo từng tài khoản (`user_id`), không có feed công cộng hay chat |
| Chia sẻ vị trí / Mua hàng trong ứng dụng (IAP) / Quảng cáo | **Không** | Không có SDK quảng cáo hay IAP (`mobile/package.json:13-31`) |
| **Mức xếp hạng dự kiến** | **3+ / Everyone** (IARC) · **4+** (App Store) | — |

### 4.2. Đối tượng người dùng mục tiêu (Target Audience)

- **Nhóm tuổi đề xuất:** **13+** (Google Play: chọn nhóm **13-15, 16-17, 18+**; **không** chọn trẻ em dưới 13 tuổi).
- **Lý do:** Nội dung ứng dụng hướng tới người học lập trình backend (sinh viên, lập trình viên PHP/Laravel) và việc chọn 13+ giúp tránh áp dụng bộ quy định **Designed for Families** không cần thiết cho ứng dụng giáo dục lập trình.

### 4.3. Ghi chú cho App Review (Apple) / App Access (Google Play)

- **Truy cập không cần đăng nhập (Guest mode):** App tự động tạo tài khoản Khách (`guest-*`) ngay lần mở đầu nên reviewer có thể vào thẳng tab **Learn** để kiểm thử Flashcard, Quiz, Analyzer, Vault, Stats và Nhắc ôn tập.
- **Tài khoản demo (để kiểm thử nâng cấp / đăng nhập / xoá tài khoản có mật khẩu):** Tạo sẵn 1 tài khoản demo trên môi trường production (hoặc chuẩn bị trước khi gửi review) và điền trực tiếp vào phần **Sign-in information / App Access** trên App Store Connect và Google Play Console.
- **Quy tắc bảo mật:** **Tuyệt đối không** ghi mật khẩu tài khoản demo vào repository (`docs/`, mã nguồn hay lịch sử git); chỉ nhập trực tiếp trên cổng Console khi nộp bản review.
- **Ghi chú ngắn gợi ý dán vào form Review Notes:**
  > *App tự động tạo tài khoản Khách khi mở lần đầu để học ngay. Để kiểm tra đăng nhập tài khoản đã đăng ký hoặc luồng xoá tài khoản có mật khẩu (`Profile → Cài đặt → Xoá tài khoản`), vui lòng dùng tài khoản demo được cung cấp trong mục Sign-in Information. Tính năng Data Analyzer mặc định chạy bộ phân tích tích hợp trên máy chủ (hoặc Gemini nếu server bật API key).*

### 4.4. Liên hệ hỗ trợ & Đầu mục cần chốt trước khi nộp (P7)

- **Email hỗ trợ (Support Email):** `<support-email@domain>` *(điền email thật trước khi nộp Google Play & App Store)*
- **Website / Support URL:** `https://nhomkinhphuonghong.com/learn/`
- **Các điểm mở cần anh Dương chốt trước khi build P6b / nộp P7:**
  1. Domain thật và email hỗ trợ cho `EXPO_PUBLIC_API_URL`, `EXPO_PUBLIC_PRIVACY_URL`, Store listing.
  2. Production có đặt `GEMINI_API_KEY` hay giữ bộ phân tích `builtin` hoàn toàn trên máy chủ.
  3. Có giữ `supportsTablet: true` (hỗ trợ iPad, cần ảnh chụp màn hình iPad) tại `mobile/app.json:12` hay đổi thành `false`.
  4. Dùng tên `"Learning Lab"` hay tên dự phòng `"Learning Lab: PHP & Laravel"` nếu tên gốc bị trùng trên App Store.
