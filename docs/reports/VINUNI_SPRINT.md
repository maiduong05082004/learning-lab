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

## Đợt 2 — Mở rộng lên 200 câu (22/12/2026)

Chủ dự án đã duyệt cập nhật nhánh riêng `feature/vinuni-ai-sprint`. Base đợt này: `8ebe2a0bbb813eecf0af6835ecfe3f3a7314911e`. Không merge main, không deploy, không đổi dependency hoặc DB schema.

- Giữ nguyên cả 40 câu gốc (chỉ thêm metadata track trong JSON); bổ sung 160 câu tự soạn. Tổng 200 câu khác nhau, 83 cơ bản / 101 trung bình / 16 nâng cao; 49 đoạn Python có kết quả chạy được kiểm thử. Đáp án đúng cân bằng A/B/C/D (50 mỗi vị trí).
- Nhóm chủ đề: AI 40, Python/data 40, toán/xác suất 30, logic 30, tình huống 20, đề thử 40. Mỗi câu có lời giải và liên kết nguồn kiến thức; số câu, thời lượng và mốc 80% là thiết kế luyện tập, không phải thông tin đề thật. Một số nguồn chỉ chỉ đến mục/chương, không có số dòng riêng.
- Lịch 50/50/60/40 câu tương ứng 22/23/24/25, 150/150/180/150 phút dự kiến. Ba ngày đầu 10 câu/phiên, ưu tiên chưa học và tăng dần độ khó. Ngày 25 đủ 40 câu trong một phiên, timer 90 phút tự đặt (không tự nộp khi hết giờ); đáp án, màu đúng/sai và XP phiên được ẩn cho đến tổng kết; mỗi đáp án vẫn lưu ngay lên backend. Chưa có cơ chế quay lại sửa đáp án hoặc phục hồi nguyên phiên thi nếu đóng app.
- Chế độ ôn câu từng sai theo ngày, ưu tiên tỷ lệ đúng thấp, không lẫn các câu chưa học hoặc ngày khác. Tổng kết có mốc 32/40, đáp án đã chọn và lời giải/nguồn cho câu sai. Không có dự báo xác suất đỗ.
- Thêm metadata track, nâng giới hạn pack; không đổi Vault card fields. Cài lại từ 40 lên 200 chỉ thêm 160 và giữ ID/tiến độ cũ. Library hiển thị số câu và số đã học mỗi ngày động theo dữ liệu.
- Phạm vi file chỉnh: `backend/app/packs/`, `backend/app/routers/study.py`, `backend/tests/test_packs.py`, web/mobile api client, Learn, StudyCard, VinuniSprint, SessionSummary và helper/tests summary. Không sửa phần ngoài phạm vi sprint.

### Kết quả kiểm thử đợt 2 (thực tế)
- `cd backend && .venv/bin/python -m pytest -q`: **172 passed, 1 skipped, 2 warnings in 13.74s**. Kiểm chứng 200 câu/6 nhóm/4 ngày, 49 snippet Python, install idempotent và nâng cấp 40→200 giữ tiến độ, lấy đủ 40 câu đề, lọc câu từng sai, cách ly tài khoản.
- `cd web && npx tsc --noEmit -p . && npm test && npm run build`: TypeScript OK, **20/20 pass**, Vite build OK (46 modules, built in 1.65s).
- `cd mobile && npx tsc --noEmit && npm test && npx expo-doctor`: TypeScript OK, **45/45 pass**, **18/18 checks passed. No issues detected!**
- Kiểm thử tương tác trình duyệt toàn bộ đề chưa chạy được: Chromium trong môi trường hiện tại thiếu executable `/usr/lib/chromium/chromium`. Không đánh dấu pass E2E; chưa chạy trên Android/iOS thật, chưa có reviewer độc lập.
- Telegram: bridge báo thiếu TELEGRAM_BOT_TOKEN trong .env; không thể gửi thông báo nhóm từ môi trường này.

Cách áp dụng sau khi nhánh được triển khai: Profile → Thư viện câu hỏi → VinUni AI Thực chiến → **Thêm 160 câu còn thiếu** (nếu đã cài 40) hoặc **Thêm 200 câu** → Học ngay. 26/12 ôn lỗi nhẹ, kiểm tra giờ thi và giấy tờ. Học hết 200 câu và đạt 32/40 là mốc luyện tự đặt, không bảo đảm đủ điều kiện hoặc đỗ.

## Deploy production — 23/12/2026 (Claude)
Bản main `6bedd46` (P16 + VinUni sau review), theo `deploy/cpanel/README.md` mục "Cập nhật bản mới". Đăng nhập bằng API token cPanel do anh Dương tạo; không dùng mật khẩu.

- Bước 0, sao lưu: cron tạm chạy đúng lệnh sao lưu hằng ngày, `cron.log` có dòng `backup: …/backups/learning_lab-20261223-121702.db.gz`; đã gỡ cron tạm, còn lại đúng 2 cron cũ.
- API: upload zip (`passenger_wsgi.py`, `requirements.txt`, `app/`), Extract, xoá zip. Trên server có 24 gói `.json`; `vinuni-ai-sprint.json` và `routers/study.py` khớp sha256 với bản build. `requirements.txt` không đổi từ lần deploy đầu nên không chạy pip.
- Restart bằng `tmp/restart.txt`; `/api/health` trả `ok`; `stderr.log` giữ nguyên 598 byte (không có lỗi mới).
- Web: `npx vite build --base=/learn/`, upload vào `public_html/learn/`, Extract, xoá zip; `/learn/` trả bản mới (`assets/index-BL_yJah2.js`).
- `node deploy/cpanel/smoke.mjs https://nhomkinhphuonghong.com`: 7/7 PASS (health, khách mới, 24 gói, đáp án khởi đầu, web `/learn/`, xoá khách tạm).
- Kiểm riêng VinUni trên production (khách tạm, đã xoá): cài gói thêm 200 câu; hàng đợi theo ngày 22/12, 23/12, 24/12 trả 50 câu (trần `limit` của API), 25/12 trả 40 câu, mỗi ngày chỉ chứa câu của ngày đó.
- Chưa kiểm: làm đề thử 90 phút trên trình duyệt hoặc máy thật.

