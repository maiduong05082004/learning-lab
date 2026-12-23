# Review: ôn thi VinUni AI Thực chiến (nhánh `feature/vinuni-ai-sprint`)

- Reviewer: Claude (code, test, gộp nhánh) và 2 agent độc lập (nội dung câu 1–100 và 101–200). Reviewer chỉ đọc, không sửa repo.
- Ngày: 2026-12-22/23. Report của người làm: `docs/reports/VINUNI_SPRINT.md` (nhánh tới commit `4d5a299`).
- Kết luận: **APPROVED sau khi sửa**. Không có đáp án sai, không có MUST. Claude đã sửa 7 SHOULD và các NIT nêu dưới đây. Nhánh được gộp vào `main` cùng P16.

## Tự kiểm của reviewer

| Hạng mục | Kết quả |
|---|---|
| Lệnh kiểm tra trên nhánh (bản checkout riêng) | Backend `176 passed`. Web: tsc OK, `20/20`, build OK. Mobile: tsc OK, `45/45` |
| 49 đoạn code Python | Chạy bằng `python3 -I`, output khớp từng ký tự với phương án đúng |
| Cấu trúc gói | 200 câu; 50/50/60/40 câu cho các ngày 22–25/12; đáp án đúng 50 câu cho mỗi vị trí A/B/C/D; không trùng câu; phương án đúng là phương án dài nhất duy nhất ở 23/200 câu |
| Nội dung | 2 reviewer tự tính lại mọi đáp án số. Không đáp án nào sai, không phương án nhiễu nào cũng đúng |
| Code | `topic_prefix` đi qua tham số SQL (`substr(topic_tag, 1, length(?)) = ?`), câu `ORDER BY` chỉ chọn từ hằng số. Chế độ `weak` không chia cho 0 (`times_reviewed > times_correct`). Link nguồn chỉ mở `https://` của developers.google.com, docs.python.org, openstax.org, ở cả web lẫn mobile. Cột `source_excerpt` đã có trong DB |

## SHOULD (đã sửa)

1. **Câu 2, 8, 9, 39:** đề không nói lớp nào là lớp dương; câu 2 chỉ nói trong gợi ý. Đề giờ ghi rõ "lớp dương: đơn gian lận". Câu 9 đổi bối cảnh từ lọc thư spam sang đơn gian lận, vì Google MLCC dùng spam làm ví dụ cho trường hợp FP mới là lỗi tốn kém.
2. **Câu 19:** đề hỏi "trả về gì" trong khi code là `print(add(3, 4))`, và `print()` trả về `None`, cũng là một phương án. Đề giờ hỏi "in ra gì".
3. **Câu 54:** "số thư bị chặn thực sự là spam" là số TP, mà tăng Recall cũng làm số này tăng. Đề giờ hỏi về tỷ lệ trong số thư bị chặn, nên chỉ còn Precision đúng.
4. **Câu 145:** "Ai nhất thiết đến sau An?" có hai người đúng (Bình và Chi). Đổi thành câu hỏi có/không, đáp án vẫn ở vị trí B.
5. **Câu 177:** đề gọi cột rò rỉ là "y", trùng tên với nhãn. Đổi sang ví dụ cột "thời điểm giao thực tế" khi dự đoán giao trễ.
6. **Câu 149:** đề không nói đổi thứ tự có thành mã khác không, nên phương án nhiễu C(4,3)=4 cũng bào chữa được. Đề giờ ghi rõ "123 khác 321".
7. **Trích nguồn lệch chỗ:** 9 câu đếm và tập hợp trích "§2.3 Truth tables". Câu 120, 148, 196 đổi sang §7.1; câu 149 sang §7.2; câu 122 sang §7.3; câu 142–144 và 191 sang §1.4 Set Operations (OpenStax Contemporary Mathematics).

## NIT

Đã sửa:
- **Câu hỏi:**
  - Sửa câu chữ: 67, 73, 77, 98, 158, 164, 175, 179, 181.
  - Câu 158 ghi rõ là "Accuracy", tránh nhầm với Precision (bài học anh Dương dùng dịch Precision là "Độ chính xác").
- **Gợi ý lộ đáp án hoặc gây hiểu nhầm:** 48, 132, 161, 166.
- **Lời giải:**
  - Câu 17: `WHERE status = 'paid'`.
  - Câu 69: "accuracy vẫn là 85%".
  - Câu 195: viết lại bằng tiếng Việt.
  - Câu 132: viết lại cho gọn.
  - Câu 154, 167, 175, 197: thuật ngữ tiếng Anh giờ kèm nghĩa tiếng Việt.
- **Trích nguồn:**
  - Câu 21 → §3.1 Terminology.
  - Câu 44, 45, 47 → trang Supervised learning.
  - Câu 61–63 và 153 → Dividing the original dataset.
  - Câu 65 → Normalization.
  - Câu 95 → `str.split` trong Library Reference.
  - Câu 131, 132, 192 → §2.1 Statements and Quantifiers.
- **Số dòng trong trích dẫn:** bỏ cụm "dòng X–Y bản đọc ngày 22/12/2026" ở 29 câu và 3 tài liệu tham khảo, vì trang web không có số dòng cố định nên người học không tìm lại được. Link đã có đoạn `#:~:text=` để nhảy tới đúng chỗ.

Để nguyên:
- **Câu 166** (tối thiểu hoá dữ liệu): vẫn trích trang MLCC Monitoring, dù trang đó không nói về quyền riêng tư. Test của nhánh yêu cầu mọi câu có link, mà trong ba tên miền được phép không có trang nào nói về chủ đề này.

## Khi gộp vào main

- **Thứ tự gói:** gói VinUni chuyển từ `order` 11 sang 24, vì 13 gói Toán của P16 dùng 11–23. Thư viện vẫn đưa gói này lên đầu, vì code sắp xếp theo id.
- **Xung đột:** `backend/tests/test_packs.py` (danh sách gói) và `deploy/cpanel/smoke.mjs` (số gói, giờ là 24). Bộ lọc Learn ở web và mobile tự gộp được: có cả "AI Thực chiến" và 4 nhóm Toán.
- **Sau khi gộp và sửa:** backend `181 passed`. Web: tsc OK, `20/20`, build OK. Mobile: tsc OK, `45/45`, `expo-doctor` 18/18. 49 đoạn Python vẫn khớp đáp án.
- **Đổi câu chữ an toàn:** gói chưa từng lên production nên không ai đã cài bản cũ. Đổi câu chữ không gây thẻ trùng, vì thẻ đã cài được ghép với câu trong gói theo đúng nguyên văn câu hỏi.

## Còn lại (backlog)

- **Ghi cứng trong code:** ngày ôn (22–25/12), tên chủ đề "AI Thực chiến" và ngày đề thử "25/12" nằm trong `backend/app/routers/study.py`, `web/src/components/VinuniSprint.tsx` và `mobile/src/screens/VinuniSprint.tsx`, trong khi `study_plan` đã có sẵn trong API. Sau 26/12 nên gỡ đi hoặc lấy dữ liệu từ API.
- **File dài:** `mobile/src/screens/LearnScreen.tsx` 414 dòng, quá giới hạn khoảng 400. Lần sau sửa màn này thì tách trước.
- **Chưa thử trên máy thật:** chưa có kiểm thử E2E trên trình duyệt hay máy thật cho đề thử 40 câu (report của nhánh cũng ghi vậy).
