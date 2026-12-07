# Review HF5: báo lỗi gửi đáp án trên Learn, timeout cho `DELETE /api/auth/me`

- Reviewer: Claude · Ngày: 2026-12-07 · Report: `docs/reports/HF5.md` (Antigravity)
- Kết luận: **APPROVED**: 0 MUST, 2 SHOULD, 3 NIT. Mời Antigravity sửa S1 và S2 trước đợt gom commit. Cả hai là chữ người dùng nhìn thấy và sửa nhanh. Em sẽ kiểm lại.
- **Re-review fix round 1: APPROVED.** S1 và S2 đã sửa đúng (chạy thật trên Chrome). Còn 2 NIT mới (N4, N5), không chặn commit. Xem mục "Re-review (fix round 1)" ở cuối file.

## Tự kiểm

| Hạng mục | Kết quả |
|---|---|
| Lệnh kiểm tra | backend `172 passed`; web `TSC_OK`, `# tests 16 # pass 16 # fail 0`, `✓ built in 1.23s`; mobile `TSC_OK`, `# tests 40 # pass 40 # fail 0`, `18/18 checks passed` |
| Chạy thật trên web (Chrome headless, `hf5-live.mjs`) | `Fetch.failRequest` (`InternetDisconnected`) cho lần gửi đầu của mỗi thẻ. **Flashcard:** lật, `3` → banner "Không gửi được, thử lại" (`role="alert"`), vẫn `Câu 1`, chưa chấm. Nhấn `3` lần nữa → gửi được, banner mất. **Trắc nghiệm** (`Câu 2`): `b` → banner, chưa chấm. `b` lần nữa → chấm, banner mất. Thứ tự request: `failed, sent, failed, sent`, không có request thừa. `errors: []`, nên hết lỗi promise không bắt (unhandled rejection) mà review P13 đã ghi. Ảnh: banner nằm giữa thanh tiến độ và thẻ, màu rose giống nút "Quên rồi" |
| Fail trước | Chép `web/src` + `web/tests` ra scratchpad. Bỏ dòng `setSubmitError(...)` → `not ok 4`, `not ok 5` (2 test Learn). Bỏ `timeoutMs` ở `deleteAccount` → `not ok 1`, `not ok 3`. Code thật: pass. Mobile cùng cấu trúc, em không chép riêng |
| Khoá theo thẻ (P13 M2) | Không hồi quy. Lỗi thì `graded` vẫn `false`, nên `settle(false)` trả khoá và chấm lại được. Đáp án trễ của lượt cũ không hiện banner (có test riêng) |

## SHOULD

**S1. Learn: lỗi 4xx cũng bảo "thử lại", nhưng thử lại bao nhiêu lần cũng không được** (`web/src/pages/LearnPage.tsx:122-126`, `mobile/src/screens/LearnScreen.tsx:137-141`).
- `catch` gộp mọi lỗi làm một. Server từ chối một câu trả lời hợp lệ khi:
  - câu hỏi đã bị xoá ở tab hoặc máy khác: `404 "Không tìm thấy câu hỏi"`;
  - phiên đã hết: `401`.
- Lúc đó người học bị kẹt ở thẻ này: chỉ có nút chấm điểm, mà chấm lần nào cũng lỗi.
- Đề xuất:
  - Lỗi mạng, timeout và 5xx: giữ "Không gửi được, thử lại".
  - `401`: "Phiên đăng nhập đã hết hạn, hãy tải lại trang". Chi tiết 401 của server là tiếng Anh ("Invalid token…"), không hiện nguyên văn được.
  - 4xx khác: hiện `err.message` (server trả tiếng Việt). Nếu được thì cho sang câu tiếp.
- Thêm một test cho nhánh 404.

**S2. Mất mạng thì giao diện hiện nguyên câu tiếng Anh "Failed to fetch"** (`web/src/api/client.ts` `request()`, `mobile/src/api/client.ts` `request()`).
- `fetch` lỗi mạng ném `TypeError("Failed to fetch")`, còn khi hết timeout thì ném `AbortError`. Cả hai đi thẳng lên giao diện.
- Ví dụ, reviewer P12b (N4) thấy câu này ở màn hướng dẫn khi offline. HF5 đang sở hữu `request()`, nên sửa ở đây là hợp lý nhất.
- Đề xuất: trong `request()`, đổi lỗi mạng thành `ApiError("Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.", 0)`, và timeout thành `ApiError("Máy chủ phản hồi quá lâu, vui lòng thử lại.", 0)`. `isAuthError` vẫn chỉ nhận 401, nên không ảnh hưởng chỗ khác.
- Thêm test cho từng nhánh.

## NIT

- **N1.** `request()` có nhánh chuyển tiếp `signal` của nơi gọi (`onCallerAbort`, cả hai client, khoảng 10 dòng mỗi bên), nhưng hiện không nơi nào truyền `signal`. Có thể bỏ cho gọn, hoặc giữ nếu sắp dùng.
- **N2.** Timeout 5 giây cũng áp cho xoá tài khoản **đăng ký** (`VaultAndHistoryViews.tsx:306`, `SettingsScreen.tsx:85`). Mạng chậm thì có trường hợp server đã xoá xong mà máy vẫn báo lỗi. Người dùng thử lại sẽ nhận 401. Không mất dữ liệu ngoài ý muốn, nhưng gây khó hiểu. Có thể tăng lên 10 giây cho trường hợp có mật khẩu, hoặc ghi chú lại.
- **N3.** Test Learn tự dựng React giả: hook giả, chuyển TSX bằng `typescript` trong `vm`. Cách này chạy đúng code thật của component, và em đã kiểm nó bắt được lỗi. Nhưng màn Learn mà dùng thêm hook khác (`useMemo`, `useContext`) thì harness phải sửa theo. Nên ghi một dòng comment ở đầu file nói harness hỗ trợ những hook nào.

## Phạm vi

Chỉ đụng đúng vùng sở hữu của HF5: `LearnPage.tsx`, `LearnScreen.tsx`, hai `client.ts`, 4 file test mới. `LearnPage.tsx` 353 dòng, `LearnScreen.tsx` 377 dòng, cả hai dưới 400. Không thêm dependency: test dùng `typescript`, vốn đã có trong `devDependencies` của cả hai bên.

## Re-review (fix round 1)

- Reviewer: Claude · Kết luận: **APPROVED**.

| Mục | Kết quả tự kiểm |
|---|---|
| **S1** | ✅ `catch` của `sendAnswer` chia ba nhánh. `401` → "Phiên đăng nhập đã hết hạn…", không có nút bỏ qua. 4xx khác → hiện `err.message` của server kèm nút "Sang câu tiếp". Mạng/timeout/5xx → "Không gửi được, thử lại". Chạy thật (`hf5-404.mjs`, trả `404 {"detail":"Không tìm thấy câu hỏi"}` bằng `Fetch.fulfillRequest`): hiện đúng câu của server, không hiện "thử lại", có nút "Sang câu tiếp". Bấm nút thì sang `Câu 2`, banner mất, thẻ 2 chấm bình thường. Request: `failed, sent`. `errors: []`. Mất mạng (`hf5-live.mjs`) vẫn PASS: `failed, sent, failed, sent` |
| **S2** | ✅ `request()` đổi `TypeError`/lỗi mạng thành `ApiError("Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.", 0)`, timeout thành `ApiError("Máy chủ phản hồi quá lâu, vui lòng thử lại.", 0)`. Abort do nơi gọi gây ra thì ném nguyên lỗi (`timedOut`). `isAuthError` không đổi (chỉ nhận 401) |
| Lệnh kiểm tra | web `TSC_OK`, `# tests 20 # pass 20 # fail 0`, `✓ built in 1.34s`; mobile `TSC_OK`, `# tests 44 # pass 44 # fail 0`, `18/18 checks passed` |
| Kích thước | `LearnPage.tsx` 376, `LearnScreen.tsx` 397 dòng: vẫn dưới 400 nhưng sát. Màn Learn có thêm gì nữa thì phải tách (đã có P14 tách file) |

### NIT mới

- **N4.** Mobile báo 401 bằng câu "Phiên đăng nhập đã hết hạn, hãy **tải lại trang**" (`mobile/src/screens/LearnScreen.tsx:144`), nhưng app không có "trang" để tải lại. Nên đổi thành "…hãy mở lại ứng dụng hoặc đăng nhập lại".
- **N5.** Thẻ cuối bị bỏ qua (4xx) thì `completeSession` không được gọi, vì hàm này chỉ chạy sau lần gửi thành công cuối cùng. Phiên đó vì vậy không có trong Lịch sử, dù các thẻ trước đã được chấm. Hiếm gặp. Nếu sửa thì gọi `completeSession` trong `handleNext` khi bỏ qua thẻ cuối và `answers.length > 0`.
