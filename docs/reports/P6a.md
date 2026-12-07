# Báo cáo Phase P6a — Icon, Adaptive Icon Android, Splash Screen

- **Owner:** Antigravity
- **Reviewer:** Claude
- **Vùng sở hữu:** `mobile/assets/`, `mobile/app.json`, `docs/reports/P6a.md`
- **Design system:** `Image 5.markdown` ("The Modern Craft Architecture" — Laravel Red `#bb0003`, Primary Container `#ff7764`, PHP Indigo `#53578d`, Secondary Container `#ccceff`, Surface `#fff4f4`, Surface Lowest `#ffffff`, tonal layering không viền 1px).

---

## 1. Đã làm gì

1. Tạo 4 file PNG sắc nét trong `mobile/assets/` bằng HTML5 Canvas trên headless Chrome (không thêm dependency vào `mobile/package.json`), và chuyển `icon.png` sang chuẩn 8-bit **RGB** (bỏ kênh alpha theo yêu cầu iOS App Store):
   - `mobile/assets/icon.png`: nền gradient Laravel Red `#c80003` → `#bb0003` → `#8f0002` kết hợp ánh `#ff7764`, biểu tượng thẻ xếp lớp (tonal layering) + chữ **L** kiến trúc + thanh mã PHP Indigo `#53578d` / `#ccceff`.
   - `mobile/assets/adaptive-icon.png`: foreground trong suốt (RGBA), biểu tượng nằm gọn trong vùng an toàn 66% giữa (safe zone Android adaptive icon), ghép với `backgroundColor: "#bb0003"` trong `mobile/app.json`.
   - `mobile/assets/splash-icon.png`: huy hiệu bo tròn gradient `#bb0003` → `#ff7764` trên nền trong suốt để hiển thị sắc nét trên nền splash `#fff4f4` (`resizeMode: "contain"`).
   - `mobile/assets/favicon.png`: biểu tượng bo tròn 64×64 cho web.
2. Cập nhật `mobile/app.json` chuẩn Expo SDK 52:
   - Thêm `"icon": "./assets/icon.png"`
   - Thêm `"splash": { "image": "./assets/splash-icon.png", "resizeMode": "contain", "backgroundColor": "#fff4f4" }`
   - Cập nhật `"android.adaptiveIcon.foregroundImage": "./assets/adaptive-icon.png"` (giữ `"backgroundColor": "#bb0003"`)
   - Thêm `"web.favicon": "./assets/favicon.png"`
   - Giữ nguyên toàn bộ `plugins` (`expo-font`, `expo-secure-store`, `expo-notifications`), `ios`, `android.package`, `scheme`, `newArchEnabled`.

---

## 2. File đã đụng

- Tạo mới:
  - `mobile/assets/icon.png`
  - `mobile/assets/adaptive-icon.png`
  - `mobile/assets/splash-icon.png`
  - `mobile/assets/favicon.png`
  - `docs/reports/P6a.md`
- Sửa:
  - `mobile/app.json`

Không sửa `deploy/`, `backend/`, `web/`, `mobile/App.tsx`, `mobile/package*.json`, `mobile/src/`.

---

## 3. Bảng kích thước & định dạng asset

| File | Kích thước | Định dạng | Dung lượng | Ghi chú |
|---|---|---|---|---|
| `mobile/assets/icon.png` | `1024x1024` | `8-bit RGB` (không alpha) | `214121 bytes` | Đạt chuẩn iOS App Store |
| `mobile/assets/adaptive-icon.png` | `1024x1024` | `8-bit RGBA` | `158524 bytes` | Nội dung chính nằm trong safe-zone 66% giữa |
| `mobile/assets/splash-icon.png` | `1024x1024` | `8-bit RGBA` | `578753 bytes` | Nền `#fff4f4`, `resizeMode: "contain"` |
| `mobile/assets/favicon.png` | `64x64` | `8-bit RGBA` | `5783 bytes` | Đồng bộ với `web.favicon` |

---

## 4. Kết quả kiểm tra từng tiêu chí

| Tiêu chí | Trạng thái | Bằng chứng |
|---|---|---|
| `icon.png` 1024×1024 RGB không alpha | ✅ | `icon.png: 1024x1024 \| 8-bit RGB \| 214121 bytes` |
| `adaptive-icon.png` 1024×1024 RGBA safe-zone + `backgroundColor` | ✅ | `adaptive-icon.png: 1024x1024 \| 8-bit RGBA \| 158524 bytes`; `app.json` có `backgroundColor: "#bb0003"` |
| `splash-icon.png` + `app.json` splash | ✅ | `splash-icon.png: 1024x1024 \| 8-bit RGBA \| 578753 bytes`; `app.json` có `splash.image`, `resizeMode: "contain"`, `backgroundColor: "#fff4f4"` |
| `favicon.png` đồng bộ `app.json` | ✅ | `favicon.png: 64x64 \| 8-bit RGBA \| 5783 bytes`; `app.json` có `web.favicon` |
| Giữ nguyên plugins & không thêm npm dep | ✅ | `mobile/package.json` không đổi; `plugins` giữ nguyên |
| `npx tsc --noEmit` | ✅ | Exit 0 |
| `npm test` | ✅ | `tests 7, pass 7, fail 0` |
| `npx expo-doctor` | ✅ | `18/18 checks passed. No issues detected!` |
| `npx expo export --platform android --platform ios` | ✅ | Bundle Android (791 modules) & iOS (790 modules) thành công, đã xoá `/tmp/expo-export-p6a` |
| Hiển thị thực tế trên launcher Android/iOS & màn hình splash máy thật | ❌ | Chưa kiểm chứng trên thiết bị/emulator (thuộc P6b / P7) |

---

## 5. Output thật các lệnh kiểm tra

### Kiểm tra thông số PNG + `tsc` + `npm test` + `expo-doctor`
```text
adaptive-icon.png: 1024x1024 | 8-bit RGBA | 158524 bytes
favicon.png: 64x64 | 8-bit RGBA | 5783 bytes
icon.png: 1024x1024 | 8-bit RGB | 214121 bytes
splash-icon.png: 1024x1024 | 8-bit RGBA | 578753 bytes

> learning-lab-mobile@1.0.0 test
> node --experimental-strip-types --no-warnings --test tests/*.test.ts

✔ profile sub-screens go back to the profile screen (1.242814ms)
✔ other tabs go back to Learn (0.168687ms)
✔ Learn hands the back press to the OS (leave the app) (0.127115ms)
✔ repeated back presses always leave the app within 3 presses (0.220205ms)
✔ parses valid HH:MM times (1.123428ms)
✔ rejects out-of-range or malformed times (0.142307ms)
✔ reminder body mentions the due count only when there are due cards (0.242693ms)
ℹ tests 7
ℹ suites 0
ℹ pass 7
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 86.038962
18/18 checks passed. No issues detected!
```

### `npx expo export --platform android --platform ios --output-dir /tmp/expo-export-p6a`
```text
Android Bundled 2350ms index.ts (791 modules)
iOS Bundled 3494ms index.ts (790 modules)
› Assets (19)
› android bundles (1): _expo/static/js/android/index-d519c6b395b4791d5ffa8d9a5f201692.hbc (2.25 MB)
› ios bundles (1): _expo/static/js/ios/index-7efaa6a2fa07bcb03fd49053dddf0389.hbc (2.24 MB)
› Files (1): metadata.json (2.64 kB)
Exported: /tmp/expo-export-p6a
```
(Đã xoá `/tmp/expo-export-p6a` sau khi kiểm tra.)

---

## 6. Vấn đề còn lại / chỗ lệch kế hoạch

- Không có chỗ lệch kế hoạch.
- Hiển thị thực tế của adaptive icon dưới các mask (hình tròn, squircle, giọt nước) trên Android launcher và màn hình splash trên máy thật sẽ được kiểm chứng khi build APK/IPA ở P6b và QA ở P7.

---

## Fix round 1 (S1)

### Lý do thêm dependency `expo-splash-screen`
- Theo review `docs/reviews/P6a.md` (mục S1), cấu hình khoá `splash` kiểu cũ trong `mobile/app.json` không tạo thuộc tính Android 12+ SplashScreen API (`windowSplashScreenBackground`, `windowSplashScreenAnimatedIcon`) khi prebuild, khiến Android API 31+ lấy nền mặc định của hệ thống và icon launcher thay vì `splash-icon.png` trên nền `#fff4f4`.
- Cài `expo-splash-screen` (`~0.29.24`, đúng SDK 52) theo phê duyệt của reviewer để dùng config plugin chuẩn Expo SDK 52. Không cần gọi `SplashScreen.preventAutoHideAsync()` trong `mobile/App.tsx` vì plugin tự ẩn splash khi khung hình đầu tiên render.

### Đã sửa
- `mobile/package.json` & `mobile/package-lock.json`: thêm `"expo-splash-screen": "~0.29.24"` via `npx expo install expo-splash-screen`.
- `mobile/app.json`: bỏ khoá `splash` kiểu cũ, thêm vào `plugins`:
  ```json
  [
    "expo-splash-screen",
    {
      "image": "./assets/splash-icon.png",
      "imageWidth": 200,
      "resizeMode": "contain",
      "backgroundColor": "#fff4f4"
    }
  ]
  ```

### Output thật các lệnh kiểm tra sau khi sửa S1

1. `cd /home/duong/www/learning-lab/mobile && npx expo install expo-splash-screen`:
```text
› Installing 1 SDK 52.0.0 compatible native module using npm
> npm install

added 1 package, and audited 911 packages in 4s
```

2. `cd /home/duong/www/learning-lab/mobile && npx tsc --noEmit && npm test && npx expo-doctor`:
```text
> learning-lab-mobile@1.0.0 test
> node --experimental-strip-types --no-warnings --test tests/*.test.ts

✔ profile sub-screens go back to the profile screen (1.055933ms)
✔ other tabs go back to Learn (0.160996ms)
✔ Learn hands the back press to the OS (leave the app) (0.147347ms)
✔ repeated back presses always leave the app within 3 presses (0.231067ms)
✔ parses valid HH:MM times (1.198169ms)
✔ rejects out-of-range or malformed times (0.208511ms)
✔ reminder body mentions the due count only when there are due cards (0.366023ms)
ℹ tests 7
ℹ suites 0
ℹ pass 7
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 109.411239
18/18 checks passed. No issues detected!
```

3. `cd /home/duong/www/learning-lab/mobile && npx expo export --platform android --platform ios --output-dir /tmp/expo-export-p6a-s1 && rm -rf /tmp/expo-export-p6a-s1`:
```text
Android Bundled 1988ms index.ts (719 modules)
iOS Bundled 3159ms index.ts (790 modules)
› Assets (19)
› android bundles (1): _expo/static/js/android/index-d519c6b395b4791d5ffa8d9a5f201692.hbc (2.25 MB)
› ios bundles (1): _expo/static/js/ios/index-7efaa6a2fa07bcb03fd49053dddf0389.hbc (2.24 MB)
› Files (1): metadata.json (2.64 kB)
Exported: /tmp/expo-export-p6a-s1
```
(Đã xoá `/tmp/expo-export-p6a-s1`.)

4. `CI=1 npx expo prebuild --clean --no-install` (chạy trên bản sao `/tmp/expo-prebuild-review`, symlink `node_modules`, đã xoá sau kiểm tra):
- `android/app/src/main/res/values/styles.xml`:
```xml
  <style name="Theme.App.SplashScreen" parent="Theme.SplashScreen">
    <item name="windowSplashScreenBackground">@color/splashscreen_background</item>
    <item name="windowSplashScreenAnimatedIcon">@drawable/splashscreen_logo</item>
    <item name="postSplashScreenTheme">@style/AppTheme</item>
  </style>
```
- `android/app/src/main/res/values/colors.xml`:
```xml
  <color name="splashscreen_background">#fff4f4</color>
```
- `drawable-{mdpi,hdpi,xhdpi,xxhdpi,xxxhdpi}/splashscreen_logo.png` được sinh đầy đủ, và `MainActivity.kt` có `SplashScreenManager.registerOnActivity(this)`.
- `ios/LearningLab/SplashScreen.storyboard` & `ios/LearningLab/Images.xcassets/SplashScreenLogo.imageset/` được sinh với `SplashScreenBackground` (`#fff4f4`) và `SplashScreenLogo` (`200x200`, `scaleAspectFit`).
