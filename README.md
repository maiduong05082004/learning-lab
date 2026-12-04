# Learning Lab — Full-Stack App (Backend + Web + Android & iOS)

**Learning Lab** (*"The Architectural Playground"*) là nền tảng học tập lập trình **PHP, Laravel, SOLID, OOP & SQL** theo phong cách gamification, tích hợp **Data Analyzer** (biến ghi chú/code thô thành flashcard & câu hỏi trắc nghiệm) và thuật toán lặp lại ngắt quãng **SM-2**.

Được phát triển hoàn chỉnh từ 3 file thiết kế ban đầu ([`Image 2.html`](./Image%202.html), [`Image 4.html`](./Image%204.html), [`Image 5.markdown`](./Image%205.markdown)).

---

## Kiến trúc dự án

```text
learning-lab/
├── backend/              # FastAPI + SQLite + JWT Auth + SM-2 + Analyzer + Pytest
├── web/                  # React + Vite + TypeScript + Tailwind CSS (Responsive Web & PWA)
├── mobile/               # React Native + Expo + TypeScript (Android + iOS + Expo Web)
├── Image 2.html          # Prototype gốc: Profile - Learning Lab
├── Image 4.html          # Prototype gốc: Learning Lab - Data Analyzer
├── Image 5.markdown      # Design System: The Modern Craft Architecture
├── start_backend.bat     # Chạy nhanh Backend + Web UI trên Windows
├── start_web_dev.bat     # Chạy nhanh Vite Web Dev Server
└── start_mobile_expo.bat # Chạy nhanh Expo Dev Server cho Android / iOS
```

---

## Tính năng đã hoàn thiện

1. **Learn (Học tập thông minh với SM-2)**
   - Hai chế độ: **Flashcard** (gợi ý, lật đáp án chi tiết, code snippet, chấm mức độ nhớ `Quên / Khó / Ổn / Dễ`) và **Trắc nghiệm 4 lựa chọn**.
   - Lọc theo chủ đề (`SOLID Principles`, `PHP Basics`, `Laravel Advanced`, `Database & SQL`, `OOP & Design Patterns`, `Custom Notes`) và ưu tiên câu đến hạn ôn tập.
2. **Analyze (AI Data Analyzer)**
   - Dán code PHP/Laravel Controller hoặc ghi chú kỹ thuật -> tự động trích xuất câu hỏi, gợi ý, đáp án và lựa chọn trắc nghiệm.
   - Hoạt động **ngay lập tức không cần API key** nhờ bộ phân tích cấu trúc built-in; tự động nâng cấp lên **Gemini** nếu cấu hình `GEMINI_API_KEY` trong `backend/.env`.
   - Lưu từng câu hoặc lưu hàng loạt vào **My Knowledge Vault**.
3. **Stats & Schedule (Thống kê & Lịch ôn tập)**
   - Tỷ lệ chính xác, số câu thành thạo, mục tiêu hằng ngày, biểu đồ hoạt động 7 ngày, lịch ôn tập 5 ngày tới và bộ sưu tập **Huy chương**.
4. **Profile & Knowledge Vault**
   - Hồ sơ gamification (`Level`, `XP Progress`, `Streak`, `Huy chương`, `Hoàn thành`).
   - Quản lý **My Knowledge Vault** (tìm kiếm, lọc, thêm mới, xóa), xem **Lịch sử học tập**, chỉnh **Giờ nhắc ôn tập**, chế độ **Sáng/Tối**, đăng ký/đăng nhập tài khoản riêng hoặc dùng ngay **tài khoản Demo**.

---

## Hướng dẫn chạy

### 1. Backend API (và Web UI tích hợp)

```bash
cd backend
python -m venv .venv
# Windows:
.venv\Scripts\activate
# macOS / Linux:
# source .venv/bin/activate

pip install -r requirements.txt
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

- Khi `web/dist` đã được build, mở **`http://localhost:8000`** để dùng trực tiếp Web App (cùng API docs tại **`http://localhost:8000/docs`**).
- Chạy test backend:
  ```bash
  cd backend
  pytest -v
  ```

### 2. Web App (Development mode)

```bash
cd web
npm install
npm run dev
```

Mở **`http://localhost:5173`** (Vite tự động proxy `/api` tới `http://127.0.0.1:8000`).

### 3. Mobile App — Android & iOS (React Native + Expo)

```bash
cd mobile
npm install
npx expo start
```

- **Android Emulator:** Nhấn `a` (app tự dùng `http://10.0.2.2:8000` để kết nối tới Backend trên máy).
- **iOS Simulator (macOS):** Nhấn `i` (app tự dùng `http://127.0.0.1:8000`).
- **Điện thoại Android / iPhone thật (Expo Go):** Quét mã QR từ terminal. App tự nhận IP LAN của máy tính qua Metro; hoặc vào **Profile → Cài đặt & Kết nối Backend** để nhập `http://<IP-LAN-của-máy>:8000`.
- **Build file cài đặt (APK/AAB/IPA):** Hỗ trợ build qua EAS (`npx eas build -p android` / `npx eas build -p ios`) với `package: com.maiduong.learninglab` và `bundleIdentifier: com.maiduong.learninglab` trong [`mobile/app.json`](./mobile/app.json).
