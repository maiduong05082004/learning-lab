# Checklist QA trên máy thật — Learning Lab (Android & iOS)

Checklist kiểm thử chấp nhận trước khi nộp Google Play & App Store (Phase P7 trong `docs/PLAN.md`).
- **Môi trường kiểm thử:** Bản build `preview` / `production` kết nối Backend HTTPS thật (`EXPO_PUBLIC_API_URL`, `EXPO_PUBLIC_PRIVACY_URL`).
- **Thiết bị khuyến nghị:**
  - Android: 1 máy Android 13+ (kiểm quyền thông báo runtime, Adaptive Icon, Splash Android 12+, nút Back).
  - iOS: 1 iPhone chạy iOS 16+ (kiểm TestFlight, SafeArea, bàn phím, Push/Local Notification prompt, Splash).
  - iPad *(có điều kiện)*: Nếu giữ `supportsTablet: true` tại `mobile/app.json:12`, cần thêm 1 iPad (hoặc simulator iPad) để kiểm tra layout và chụp ảnh màn hình iPad bắt buộc cho App Store.

---

## 1. Đăng ký, Đăng nhập, Khách & Nâng cấp tài khoản

| # | Hạng mục | Các bước thực hiện | Kết quả mong đợi | Android | iOS |
|---|---|---|---|---|---|
| 1.1 | Khởi động lần đầu (Tài khoản Khách tách biệt) | 1. Cài mới app (chưa có token).<br>2. Mở app trên 2 máy khác nhau (Máy A và Máy B).<br>3. Trên Máy A, thêm 1 câu hỏi vào Vault. | 1. App tự động tạo tài khoản Khách (`guest-*`) rồi hiện màn hướng dẫn lần đầu (case 1.11); bấm **Bỏ qua** thì vào tab Learn.<br>2. Máy B không thấy câu hỏi vừa thêm ở Máy A (2 tài khoản khách tách biệt hoàn toàn). | [ ] | [ ] |
| 1.2 | Nâng cấp Khách lên tài khoản thật giữ nguyên tiến độ | 1. Ở tài khoản Khách, học vài câu để có XP > 0 và thêm 1 câu mới vào Vault.<br>2. Mở **Profile**, tại thẻ **Lưu tiến độ học** bấm **Tạo tài khoản, giữ tiến độ** (hoặc bấm **Đăng xuất / Đổi tài khoản** ở cuối trang).<br>3. Nhập tên hiển thị (≥ 2 ký tự), email mới, mật khẩu (≥ 6 ký tự) rồi bấm xác nhận. | 1. Gọi `POST /api/auth/upgrade` thành công, lưu token mới vào `SecureStore`.<br>2. Toàn bộ XP, level, streak, huy chương và câu hỏi trong Vault được giữ nguyên; `is_guest` chuyển thành `false`. | [ ] | [ ] |
| 1.3 | Đăng ký tài khoản mới & kiểm tra lỗi 409 / 422 | 1. Đăng ký với email đã tồn tại.<br>2. Đăng ký với mật khẩu < 6 ký tự hoặc tên < 2 ký tự.<br>3. Đăng ký với email hợp lệ chưa từng dùng. | 1. Email trùng báo lỗi tiếng Việt (HTTP 409).<br>2. Dữ liệu không hợp lệ báo lỗi 422 tiếng Việt rõ ràng, không crash.<br>3. Email mới tạo tài khoản thành công, có sẵn 6 câu hỏi khởi đầu. | [ ] | [ ] |
| 1.4 | Đăng nhập & lưu phiên an toàn | 1. Nhập sai mật khẩu → bấm Đăng nhập.<br>2. Nhập đúng email + mật khẩu → bấm Đăng nhập.<br>3. Tắt hẳn app (kill process) rồi mở lại. | 1. Sai mật khẩu báo lỗi HTTP 401 tiếng Việt.<br>2. Đúng mật khẩu vào màn chính.<br>3. Mở lại app vẫn giữ phiên đăng nhập (đọc token từ `SecureStore`). | [ ] | [ ] |
| 1.5 | Bàn phím không che ô nhập | 1. Mở màn Đăng nhập/Đăng ký, chạm vào ô cuối cùng (Mật khẩu / Danh hiệu). | Bàn phím mở lên, thanh Bottom Tab Bar tự ẩn và nội dung cuộn được, không che nút bấm hoặc ô đang nhập. | [ ] | [ ] |
| 1.6 | Đăng xuất tài khoản đã đăng ký (HF4) | 1. Đang đăng nhập tài khoản đã đăng ký.<br>2. Mở **Profile**, bấm **Đăng xuất / Đổi tài khoản**.<br>3. Trên hộp xác nhận **"Đăng xuất / Đổi tài khoản?"**, bấm **Đăng xuất**.<br>4. Tắt hẳn app rồi mở lại. | 1. Token bị xoá khỏi `SecureStore`, nhắc ôn tập cục bộ bị huỷ, app chuyển về màn hình Auth toàn màn hình (không thanh tab).<br>2. Mở lại app không còn giữ phiên cũ (tạo phiên khách mới nếu chưa đăng nhập lại). | [ ] | [ ] |
| 1.7 | Khách bấm đăng xuất — cảnh báo giữ tiến độ (HF4) | 1. Đang dùng tài khoản Khách (đã học vài câu hoặc thêm câu hỏi).<br>2. Mở **Profile**, bấm **Đăng xuất / Đổi tài khoản**.<br>3. Trên hộp cảnh báo **"Tài khoản khách chưa lưu, đăng xuất sẽ mất tiến độ"**, bấm **Tạo tài khoản để giữ**.<br>4. Bấm lại **Đăng xuất / Đổi tài khoản** → bấm **Vẫn đăng xuất**. | 1. Bước 2 hiện hộp cảnh báo **"Tài khoản khách chưa lưu, đăng xuất sẽ mất tiến độ"** với 2 nút **Tạo tài khoản để giữ** và **Vẫn đăng xuất** (cùng nút **Huỷ**).<br>2. Bước 3 đóng cảnh báo, cuộn tới và mở sẵn form **Lưu tiến độ học** (`UpgradeGuestCard`).<br>3. Bước 4 xoá token khách khỏi `SecureStore`, huỷ nhắc ôn tập cục bộ và chuyển ra màn hình Auth toàn màn hình (không thanh tab); mở lại app không còn giữ phiên khách cũ. | [ ] | [ ] |
| 1.8 | Đăng nhập trên máy thứ 2 sau khi nâng cấp Khách | 1. Trên Máy A, hoàn thành nâng cấp Khách lên tài khoản thật (case 1.2).<br>2. Trên **Máy B** (máy thứ hai hoặc sau khi đăng xuất), đăng nhập bằng email + mật khẩu vừa nâng cấp. | Máy B hiển thị đầy đủ XP, level, streak, huy chương và toàn bộ câu hỏi đã tạo trong Vault từ Máy A. | [ ] | [ ] |
| 1.9 | Bấm đúp ở màn Đăng nhập / Đăng ký (HF3) | 1. Mở màn Auth (Profile → **Đăng xuất / Đổi tài khoản** → xác nhận đăng xuất).<br>2. Bấm thật nhanh 2 lần vào **Dùng thử không cần đăng ký** (hoặc **Đăng ký** với email mới). | Chỉ tạo **1** tài khoản; trong lúc chờ, nút vừa bấm hiện **Đang tạo tài khoản khách...** / **Đang xử lý...**, các nút khác mờ và không bấm được; không hiện lỗi "Email đã được đăng ký" sau khi đăng ký thành công. | [ ] | [ ] |
| 1.10 | Giới hạn đăng nhập sai theo IP thật (review P5b S1) | 1. Máy A dùng Wi-Fi, máy B dùng 4G (khác IP).<br>2. Trên máy A, đăng nhập sai mật khẩu liên tục 11 lần.<br>3. Ngay sau đó, trên máy B đăng nhập đúng. | 1. Máy A bị chặn với thông báo "Quá nhiều yêu cầu, vui lòng thử lại sau." (HTTP 429).<br>2. Máy B vẫn đăng nhập được, chứng tỏ server tính giới hạn theo IP của từng người dùng chứ không theo IP của proxy. | [ ] | [ ] |
| 1.11 | Hướng dẫn lần đầu (P12) | 1. Cài mới app, mở lần đầu (tài khoản khách mới).<br>2. Bước 1 chọn 2 chủ đề, bấm thật nhanh 2 lần vào **Thêm 2 chủ đề và tiếp tục**.<br>3. Bước 2 chọn **20** câu/ngày.<br>4. Bước 3 chọn giờ nhắc **20:00** rồi bấm **Bắt đầu học**.<br>5. Tắt hẳn app rồi mở lại.<br>6. Trên máy khác: mở app, bấm **Bỏ qua** ngay ở bước 1.<br>7. Máy thứ ba: ở bước 2 chạm đúp thật nhanh **Tiếp tục**; sang bước 3 thì bấm nút Back của Android 3 lần. | 1. Vault có thêm câu của 2 gói, không có câu trùng dù bấm đúp.<br>2. Sau bước 4, hệ điều hành hỏi quyền thông báo ngay; **Cài đặt** hiện mục tiêu 20 và giờ nhắc 20:00.<br>3. Mở lại app không thấy hướng dẫn nữa.<br>4. **Bỏ qua** vào thẳng tab Learn với các câu khởi đầu; mở lại app cũng không thấy hướng dẫn.<br>5. Chạm đúp ở bước 2 chỉ sang bước 3 (không tự lưu, không hỏi quyền thông báo); Back lần 1 về bước 2, lần 2 về bước 1, lần 3 thoát app (Android). | [ ] | [ ] |

---

## 2. Học Flashcard & Quiz (SM-2, XP, Streak)

| # | Hạng mục | Các bước thực hiện | Kết quả mong đợi | Android | iOS |
|---|---|---|---|---|---|
| 2.1 | Học chế độ Flashcard (SM-2) | 1. Tại tab **Learn**, chọn chế độ Flashcard.<br>2. Bấm xem gợi ý/đáp án.<br>3. Chọn đánh giá **Lại (1)**, **Khó (3)**, **Tốt (4)** hoặc **Dễ (5)**. | 1. Thẻ lật/hiển thị đáp án mượt.<br>2. XP tăng đúng mức (5 / 15 / 25 / 30 XP), cập nhật `next_review_at` theo SM-2.<br>3. Nếu học lần đầu trong ngày, streak tăng lên đúng. | [ ] | [ ] |
| 2.2 | Học chế độ Quiz (Trắc nghiệm) | 1. Chọn chế độ Quiz.<br>2. Chọn 1 đáp án đúng và 1 đáp án sai.<br>3. Hoàn thành hết phiên học. | 1. Hiển thị phản hồi đúng/sai ngay lập tức.<br>2. Hoàn thành phiên ghi nhận vào `POST /api/study/sessions` và cộng tổng XP, cập nhật `completed_count`. | [ ] | [ ] |
| 2.3 | Badge số câu đến hạn | 1. Hoàn thành các câu đến hạn trong hàng đợi.<br>2. Quan sát badge đỏ trên tab **Learn**. | Số lượng trên badge giảm tương ứng và ẩn khi `dueCount = 0`. | [ ] | [ ] |
| 2.4 | Tổng kết phiên, ôn lại câu sai, rung phản hồi (P13) | 1. Ở tab **Learn**, chế độ Flashcard, học hết một lượt: chấm **Quên** cho 2 câu, **Dễ** cho các câu còn lại.<br>2. Để ý độ rung của máy mỗi lần chấm.<br>3. Ở màn tổng kết, bấm **Ôn lại 2 câu sai**, lật từng thẻ tới **Xong, về tổng kết**.<br>4. Mở tab **Stats**. | 1. Câu chấm **Quên** rung kiểu báo lỗi, câu đúng rung kiểu báo thành công (máy tắt rung hệ thống thì không rung, app không lỗi).<br>2. Tổng kết hiện số câu đúng/tổng, % chính xác, XP, thời gian, tiến độ mục tiêu hôm nay và đúng 2 câu sai.<br>3. Khi ôn lại câu sai không có nút chấm điểm; XP và số câu đến hạn ở Stats **không** đổi so với lúc vừa xong lượt. | [ ] | [ ] |
| 2.5 | Thư viện câu hỏi (P11) | 1. Mở **Profile → Thư viện câu hỏi**.<br>2. Bấm **Thêm 12 câu vào Vault** ở một gói, bấm thật nhanh 2 lần.<br>3. Ở tab **Learn**, chọn chủ đề **Custom Notes** khi chưa có câu nào, bấm **Thêm gói câu hỏi**. | 1. Nút đổi thành **Đã có đủ trong Vault**, thanh tiến độ 12/12 câu; Vault tăng đúng 12 câu, không trùng.<br>2. Thông báo có nút **Học ngay** đưa về tab Learn.<br>3. Nút ở bước 3 mở thẳng Thư viện. | [ ] | [ ] |

---

## 3. Data Analyzer (Ghi chú / Code → Vault)

| # | Hạng mục | Các bước thực hiện | Kết quả mong đợi | Android | iOS |
|---|---|---|---|---|---|
| 3.1 | Phân tích ghi chú hoặc code PHP/Laravel | 1. Chuyển sang tab **Analyze**.<br>2. Dán đoạn ghi chú kỹ thuật hoặc code PHP/Laravel (≥ 10 ký tự).<br>3. Bấm Phân tích. | 1. Trả về danh sách thẻ học xem trước (`cards`), chủ đề nhận diện (`detected_topics`) và độ chính xác.<br>2. Không bị bàn phím che nút Phân tích. | [ ] | [ ] |
| 3.2 | Lưu thẻ từ Analyzer vào Vault | 1. Sau khi phân tích xong, bấm lưu các thẻ vào Kho kiến thức (Vault).<br>2. Mở **Profile → Kho kiến thức (Vault)**. | Các thẻ vừa lưu xuất hiện trong Vault với `source_type = analyzer`, `vault_count` tăng tương ứng. | [ ] | [ ] |
| 3.3 | Dữ liệu đầu vào quá ngắn | 1. Nhập chuỗi < 10 ký tự rồi bấm Phân tích. | Hiển thị thông báo lỗi hợp lệ (422 tiếng Việt) hoặc chặn ở client, không crash. | [ ] | [ ] |

---

## 4. Vault (Kho kiến thức) & Thống kê / Lịch ôn tập

| # | Hạng mục | Các bước thực hiện | Kết quả mong đợi | Android | iOS |
|---|---|---|---|---|---|
| 4.1 | Tìm kiếm & lọc theo chuyên đề trong Vault | 1. Vào **Profile → Kho kiến thức**.<br>2. Nhập từ khoá vào ô tìm kiếm.<br>3. Chọn chip lọc theo chuyên đề (VD: `SOLID Principles`, `Laravel Advanced`). | Danh sách câu hỏi lọc chính xác theo từ khoá và chuyên đề. | [ ] | [ ] |
| 4.2 | Thêm mới & Xoá câu hỏi trong Vault | 1. Bấm thêm câu hỏi mới, điền đủ thông tin (chú ý bàn phím không che ô cuối) rồi Lưu.<br>2. Bấm xoá câu hỏi vừa tạo. | 1. Câu hỏi mới hiển thị ngay trong danh sách.<br>2. Xoá thành công, biến mất khỏi Vault và giảm `vault_count`. | [ ] | [ ] |
| 4.3 | Thống kê & Lịch sử học | 1. Mở tab **Stats**.<br>2. Mở **Profile → Lịch sử học tập**. | 1. Tab Stats hiển thị đúng XP, cấp độ, số câu đến hạn, tiến độ mục tiêu ngày; bấm nút ôn tập chuyển về tab Learn.<br>2. Lịch sử học tập hiển thị các phiên vừa hoàn thành. | [ ] | [ ] |

---

## 5. Nhắc ôn tập cục bộ (Local Notifications)

| # | Hạng mục | Các bước thực hiện | Kết quả mong đợi | Android | iOS |
|---|---|---|---|---|---|
| 5.1 | Xin quyền thông báo đúng lúc (không hỏi ngay khi mở app) | 1. Cài mới app, mở lần đầu tiên.<br>2. Ở màn hướng dẫn, chọn một giờ nhắc ở bước 3 rồi bấm **Bắt đầu học** (case 1.11).<br>3. Trên máy khác: bỏ qua hướng dẫn, rồi hoàn thành 1 câu học ở tab Learn **hoặc** bấm Lưu trong Cài đặt. | 1. Lúc mới mở app **không** bật popup xin quyền thông báo.<br>2. Hộp thoại xin quyền hệ thống (Android 13+ / iOS) bật ngay sau **Bắt đầu học**, và không hỏi lại sau buổi học đầu.<br>3. Khi đã bỏ qua hướng dẫn: hộp thoại chỉ bật ngay sau thao tác học hoặc lưu Cài đặt. | [ ] | [ ] |
| 5.2 | Đổi giờ nhắc & nội dung có số câu đến hạn | 1. Đảm bảo đang có `dueCount > 0` (hoặc `= 0`).<br>2. Vào **Profile → Cài đặt**, đổi **Giờ nhắc ôn tập** tới 2 phút sau giờ hiện tại, bật nhắc, bấm **Lưu thay đổi**.<br>3. Đưa app ra nền (Home) và đợi tới giờ hẹn. | Thông báo cục bộ xuất hiện đúng giờ với tiêu đề `"Đến giờ ôn tập rồi!"` và nội dung chứa đúng số câu đến hạn (`"Bạn có X câu đến hạn ôn tập..."`) nếu `dueCount > 0`. | [ ] | [ ] |
| 5.3 | Tắt nhắc ôn tập | 1. Vào **Profile → Cài đặt**, gạt tắt **Bật nhắc lịch học tập**.<br>2. Bấm **Lưu thay đổi**.<br>3. Chờ qua giờ đã hẹn trước đó. | Lịch thông báo cũ bị huỷ (`cancelScheduledNotificationAsync`), không có thông báo nào nổ ra. | [ ] | [ ] |
| 5.4 | Huỷ nhắc khi xoá tài khoản | 1. Đang bật nhắc ôn tập ở giờ sắp tới.<br>2. Thực hiện xoá tài khoản ở mục 6. | Lịch nhắc ôn tập bị huỷ ngay lập tức, không còn thông báo sau khi đã xoá tài khoản. | [ ] | [ ] |

---

## 6. Xoá tài khoản 2 bước & Chính sách quyền riêng tư

| # | Hạng mục | Các bước thực hiện | Kết quả mong đợi | Android | iOS |
|---|---|---|---|---|---|
| 6.1 | Xem Chính sách quyền riêng tư | 1. Vào **Profile → Cài đặt → Chính sách quyền riêng tư**.<br>2. Bấm nút **Mở bản web (privacy.html)** (nếu có cấu hình `EXPO_PUBLIC_PRIVACY_URL`). | 1. Modal hiển thị rõ 3 mục (Dữ liệu thu thập, Analyzer & AI bên thứ ba, Quyền xoá tài khoản).<br>2. Bấm mở bản web mở trình duyệt tới đúng `https://nhomkinhphuonghong.com/learn/privacy.html`. | [ ] | [ ] |
| 6.2 | Xoá tài khoản thường — nhập sai mật khẩu | 1. Đăng nhập tài khoản đã đăng ký.<br>2. Vào **Cài đặt → Xoá tài khoản** → bấm **Xoá tài khoản** (bước 1).<br>3. Nhập sai mật khẩu → bấm **Xác nhận xoá** (bước 2). | API trả HTTP 403 (`"Mật khẩu không đúng"`), hiển thị lỗi ngay trong hộp xác nhận, tài khoản vẫn còn nguyên. | [ ] | [ ] |
| 6.3 | Xoá tài khoản thường — nhập đúng mật khẩu | 1. Nhập đúng mật khẩu → bấm **Xác nhận xoá**.<br>2. Thử đăng nhập lại bằng email/mật khẩu vừa xoá. | 1. API `DELETE /api/auth/me` trả thành công.<br>2. Token bị xoá khỏi `SecureStore`, nhắc ôn tập bị huỷ, app chuyển ra màn hình đăng nhập toàn màn hình (`signedOut`).<br>3. Đăng nhập lại bằng tài khoản cũ báo lỗi 401 (đã bị xoá khỏi DB). | [ ] | [ ] |
| 6.4 | Xoá tài khoản Khách (2 bước, không cần mật khẩu) | 1. Đang dùng tài khoản Khách.<br>2. Vào **Cài đặt → Xoá tài khoản** → bấm **Xoá tài khoản** → bấm **Xác nhận xoá**. | Không yêu cầu nhập mật khẩu (hiển thị dòng `"Tài khoản khách không cần nhập mật khẩu."`), xoá thành công và đăng xuất ra màn hình Auth. | [ ] | [ ] |

---

## 7. Mất mạng / Backend tạm dừng

| # | Hạng mục | Các bước thực hiện | Kết quả mong đợi | Android | iOS |
|---|---|---|---|---|---|
| 7.1 | Mất mạng khi mở app (đã đăng nhập trước đó) | 1. Đăng nhập tài khoản (đã có token trong `SecureStore`).<br>2. Bật Chế độ máy bay (tắt Wi-Fi + 4G/5G) hoặc tạm dừng backend.<br>3. Tắt hẳn app rồi mở lại. | 1. App hiển thị màn hình **"Chưa kết nối được Backend"** kèm thông báo lỗi và nút **Thử lại**.<br>2. **Không** xoá token, **không** tạo đè tài khoản khách mới (`!isAuthError` giữ nguyên phiên). | [ ] | [ ] |
| 7.2 | Có mạng trở lại & bấm Thử lại | 1. Tắt Chế độ máy bay (hoặc bật lại backend).<br>2. Bấm nút **Thử lại**. | App tải lại profile và tiến độ cũ nguyên vẹn, không mất dữ liệu hay XP. | [ ] | [ ] |
| 7.3 | Mất mạng giữa lúc thao tác | 1. Tắt mạng khi đang ở tab Analyze hoặc Settings.<br>2. Bấm Phân tích hoặc Lưu thay đổi. | Hiện thông báo lỗi mạng rõ ràng, app không văng (crash). | [ ] | [ ] |

---

## 8. Nút Back Android

| # | Hạng mục | Các bước thực hiện | Kết quả mong đợi | Android | iOS |
|---|---|---|---|---|---|
| 8.1 | Đang ở màn con của Profile | 1. Mở **Profile → Kho kiến thức** (hoặc **Lịch sử học**, **Cài đặt**, **Auth**).<br>2. Nhấn nút Back vật lý / cử chỉ Back của Android. | Quay về màn chính của tab **Profile**, không thoát app. | [ ] | N/A |
| 8.2 | Đang ở tab khác (Analyze / Stats / Profile) | 1. Chuyển sang tab **Analyze**, **Stats** hoặc **Profile** (màn chính).<br>2. Nhấn nút Back Android. | Chuyển về tab **Learn**, không thoát app. | [ ] | N/A |
| 8.3 | Đang ở tab Learn (hoặc màn Auth sau khi xoá tài khoản) | 1. Đứng ở tab **Learn**.<br>2. Nhấn nút Back Android. | Thoát ứng dụng theo hành vi mặc định của hệ điều hành. | [ ] | N/A |

---

## 9. Icon, Adaptive Icon & Splash Screen (Android 12+ & iOS)

| # | Hạng mục | Các bước thực hiện | Kết quả mong đợi | Android | iOS |
|---|---|---|---|---|---|
| 9.1 | App Icon & Adaptive Icon | 1. Cài app lên màn hình chính.<br>2. Kiểm tra trên launcher có bo tròn / giọt nước / hình vuông (Android) và trên Home Screen iOS. | Icon hiển thị sắc nét, không bị cắt méo logo; nền adaptive icon Android `#bb0003` khớp `mobile/app.json:20-23`. | [ ] | [ ] |
| 9.2 | Splash Screen (Light & Dark OS theme) | 1. Đặt hệ điều hành ở chế độ **Light** → tắt hẳn app và mở lại.<br>2. Đổi hệ điều hành sang **Dark** → tắt hẳn app và mở lại. | Splash screen nền `#fff4f4` (`mobile/app.json:39`, `userInterfaceStyle: "light"` tại `mobile/app.json:9`) hiển thị logo `splash-icon.png` cân đối, không bị chớp đen/trắng bất thường ở cả 2 chế độ OS, sau đó chuyển mượt vào app. | [ ] | [ ] |
| 9.3 | Giao diện Light / Dark Mode trong app | 1. Bật/tắt công tắc Dark Mode ở Top Bar hoặc Settings. | Toàn bộ màu chữ, thẻ, StatusBar chuyển đổi rõ ràng, không bị chữ trắng trên nền trắng hay mất độ tương phản. | [ ] | [ ] |
| 9.4 | Hiển thị trên iPad *(có điều kiện)* | 1. Kiểm tra `mobile/app.json:12` (`supportsTablet: true`).<br>2. Nếu giữ `true`, mở app trên iPad ở các tab Learn, Analyze, Stats, Profile và màn Auth. | Giao diện cân đối, không vỡ layout/cắt chữ, bàn phím không che ô nhập, đủ điều kiện chụp ảnh màn hình iPad nộp App Store. *(Nếu chốt không hỗ trợ iPad, đổi `supportsTablet: false` trước khi build P6b và đánh dấu N/A).* | N/A | [ ] |

---

**Kết luận QA:**
- Người kiểm thử: ______________________
- Ngày kiểm thử: ______________________
- Build Android (versionCode / EAS ID): ______________________
- Build iOS (buildNumber / TestFlight): ______________________
- Trạng thái tổng thể: [ ] Đạt đủ điều kiện nộp Store  |  [ ] Cần sửa lỗi (đính kèm ghi chú)
