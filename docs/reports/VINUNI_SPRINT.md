# Nâng cấp ôn thi VinUni AI Thực chiến — 22/12/2026

## Phạm vi

Bản nâng cấp dựa trên nhánh `main` tại commit `8493bbcb558822a5e117237825e074c49b8b92b8`. Không đổi stack, dependency, schema SQLite hay dữ liệu học cũ. Không tự động cài gói cho tài khoản hiện có.

- `backend/app/packs/vinuni-ai-sprint.json`: một nguồn dữ liệu chính, 40 câu tự soạn có 4 phương án, lời giải, độ khó, gợi ý, mã Python khi phù hợp, nguồn và mục đọc, 4 ngày ôn và 9 tài liệu tham khảo. Không chứa thông tin cá nhân từ thư dự thi.
- `backend/app/packs/__init__.py`, `routers/packs.py`: kiểm tra gói, giữ nguồn qua cài đặt; metadata lộ trình, nguồn tham khảo và số câu đã học mỗi ngày. Các gói cũ giữ nguyên định dạng API.
- `routers/study.py`: tham số tùy chọn `topic_prefix` (so khớp tiền tố literal, cùng điều kiện ở cả hàng đợi đến hạn và fallback); không thay đổi cách xếp lịch SM-2.
- Web & mobile: gói nổi bật, nút học ngay đúng category, lộ trình 22–25/12, chọn ngày, trắc nghiệm ngày 25, đồng hồ 45 phút, nguồn mở được khi xem lời giải, đối chiếu đáp án đã chọn. Gợi ý chỉ hiện theo yêu cầu; 10 câu luyện đề không có gợi ý. Onboarding hiện đúng số câu theo từng gói, chọn AI thì vào đúng chủ đề.
- Test mới: nạp gói; nguồn; phân bổ đáp án; chạy mẫu Python; cài lại không trùng; lọc ngày, fallback, phân quyền và theo dõi tiến độ thực tế.
- Sửa smoke test cPanel để phản ánh 11 gói.

## Lộ trình

| Ngày | Mục tiêu | Số câu |
|---|---|---:|
| 22/12 | TP, FP, FN, Precision, Recall, Accuracy, F1 và tập test | 10 |
| 23/12 | Python thuần, list, dict, lọc, nhóm và đếm dữ liệu | 10 |
| 24/12 | Xác suất, logic, overfitting, dữ liệu triển khai và fairness | 10 |
| 25/12 | Luyện đề tổng hợp (45 phút; chữa ngay từng câu, dành thêm thời gian chữa lỗi) | 10 |
| 26/12 | Ôn công thức và câu sai, kiểm tra ca thi và giấy tờ | — |

Mốc 8/10 trong trắc nghiệm là **mục tiêu luyện tập tự đặt**, không phải điều kiện đỗ. VinUni chỉ công bố phạm vi đánh giá, chưa xác minh điểm chuẩn, số câu hay thời lượng Khóa VI trong nguồn công khai đã đọc. Các câu tự soạn không phải đề thi thật; nguồn cộng đồng được dán nhãn riêng.

## Kết quả tự kiểm (môi trường sandbox, không phải production)

- Backend: `171 passed, 1 skipped, 2 warnings`; các cảnh báo từ pytest/Starlette.
- Web: TypeScript không lỗi, `npm test`: 20/20, `npm run build` thành công.
- Mobile: TypeScript không lỗi, `npm test`: 44/44, `expo-doctor`: 18/18 checks passed.
- Chromium headless chạy trực tiếp web build + FastAPI với cơ sở dữ liệu tạm: bỏ qua onboarding, chọn AI, cài 40 câu, nguồn chính thức, học ngay đúng buổi, bật gợi ý, lật thẻ, hiện liên kết nguồn, chấm điểm, chuyển buổi 23 và 25, đồng hồ chạy, chọn sai và hiện đối chiếu; không có page error.
- Chưa chạy trên máy Android/iOS thật; chưa có reviewer độc lập; chưa deploy cPanel/production; không coi kiểm tra sandbox là phát hành.

## Cách áp dụng bản patch (nếu chưa được commit/push)

Tại repo sạch, trên đúng base, đặt file patch bên ngoài repo. Kiểm tra trước:

```bash
git status
git apply --check /duong-dan/learning-lab-vinuni-sprint.patch
git apply /duong-dan/learning-lab-vinuni-sprint.patch
```

Khởi động lại backend để nạp file JSON mới và build lại web (`cd web && npm run build`), sau đó triển khai theo `deploy/cpanel/README.md` nếu đang dùng cPanel. Nếu đang dùng APK cũ, backend có gói mới nhưng muốn có lọc ngày/gợi ý/nguồn/đồng hồ mới thì cần chạy bản mobile cập nhật.

Mở Learning Lab → Profile → Thư viện câu hỏi → VinUni AI Thực chiến → Thêm 40 câu → Học ngay → chọn ngày. Hoặc chọn chủ đề AI trên Learn, rồi mở thư viện nếu chưa cài. Cài gói nhiều lần không thêm câu trùng.

Tình trạng commit/push: chủ dự án đã duyệt tạo commit trên nhánh riêng `feature/vinuni-ai-sprint`; chưa merge vào main, chưa có review độc lập và chưa triển khai production.
