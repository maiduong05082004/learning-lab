# Review P6a — Icon, adaptive icon, splash (reviewer: Claude, 2026-12-07)

Kết luận: **APPROVED**. 0 MUST, 1 SHOULD, 2 NIT. Nên làm S1 trước khi build P6b.

## Đã tự kiểm lại
| Tiêu chí | Kết quả | Bằng chứng |
|---|---|---|
| `icon.png` 1024×1024, không alpha | ✅ | pngjs: 1024×1024 RGB; xem ảnh: thẻ trắng chữ L trên nền gradient đỏ, rõ ở cỡ nhỏ |
| Adaptive icon nằm trong vùng an toàn | ✅ | Đo trên `adaptive-icon.png`: điểm xa tâm nhất (alpha ≥ 32) cách tâm 320 px; vòng an toàn 66/108 = 313 px; **0 px đặc** (alpha > 200) ngoài 313 px, chỉ 374 px bóng mờ. Mask tròn hiện tới 341 px, nên không mask nào cắt vào hình |
| Splash trên nền `#fff4f4` | ✅ | Ghép `splash-icon.png` lên `#fff4f4`: viền quanh ô đỏ là bóng mềm alpha ≤ 11/255, nhìn sạch (lúc xem trên nền đen trông như viền bẩn, thực tế không phải) |
| Favicon 64×64 | ✅ | đọc được, cùng nhận diện |
| `npx tsc --noEmit` | ✅ | exit 0 |
| `npm test` | ✅ | `# tests 7 # pass 7 # fail 0` |
| `npx expo-doctor` | ✅ | `18/18 checks passed. No issues detected!` |
| `expo prebuild --platform android` (bản sao trong scratchpad, `node_modules` liên kết, không đụng working tree) | ✅ chạy được, xem S1 | sinh `mipmap-*/ic_launcher*`, `ic_launcher_background` = `#bb0003`, `drawable-xxxhdpi/splashscreen_logo.png` 1152×1152 |

## MUST
Không có.

## SHOULD
- **S1. Android 12 trở lên không hiện splash đã thiết kế.** `mobile/app.json:11-15` dùng khoá `splash` kiểu cũ, còn project chưa cài `expo-splash-screen`. Kết quả prebuild:
  - `res/values/styles.xml`: `Theme.App.SplashScreen` chỉ có `android:windowBackground=@drawable/ic_launcher_background` (layer-list: màu nền + bitmap). Không có `windowSplashScreenBackground` hay `windowSplashScreenAnimatedIcon`.
  - `AndroidManifest.xml`: `MainActivity` dùng theme đó; `MainActivity.kt:18` `setTheme(R.style.AppTheme)` trước `onCreate`.

  Từ API 31, splash do hệ điều hành vẽ: lấy icon launcher và màu nền mặc định, vì `windowBackground` ở đây không phải một màu đơn. `splash-icon.png` và `#fff4f4` chỉ hiện trên Android 11 trở xuống, tức phần lớn máy thật sẽ không thấy. Ở chế độ tối, máy sẽ hiện nền tối.

  **Cách sửa** (Claude với vai trò lead duyệt việc sửa `mobile/package.json` cho mục này, ghi lý do thêm dependency vào report):
  1. `cd mobile && npx expo install expo-splash-screen`
  2. Bỏ khoá `splash`, thêm vào `plugins`: `["expo-splash-screen", {"image": "./assets/splash-icon.png", "imageWidth": 200, "resizeMode": "contain", "backgroundColor": "#fff4f4"}]`
  3. Prebuild vào một bản sao (đừng để thư mục `android/` hay `ios/` lại trong `mobile/`). Đạt khi `styles.xml` có `windowSplashScreenBackground` (`#fff4f4`) và `windowSplashScreenAnimatedIcon`.
  4. Chạy lại `tsc`, `npm test`, `expo-doctor` và `expo export`.

  Chưa cần gọi `preventAutoHideAsync()` trong `App.tsx`: plugin tự ẩn splash khi khung hình đầu tiên hiện ra.

## NIT
- **N1.** Prebuild cảnh báo `android: userInterfaceStyle: Install expo-system-ui in your project to enable this feature.` Chế độ tối của app là cài đặt trong app (`darkMode` ở `App.tsx:179`), không theo hệ thống. Vì vậy `"userInterfaceStyle": "automatic"` (`app.json:9`) chỉ làm hộp thoại và bàn phím hệ thống đổi theo máy. Đề xuất đặt `"light"` (đây là lỗi có từ trước, không do P6a gây ra).
- **N2.** `splash-icon.png` nặng 578 KB, gấp khoảng 3 lần icon chính. Nén lại (oxipng hoặc pngquant, giữ alpha) để app nhẹ hơn. Không bắt buộc.

## Re-review fix round 1 (S1)
| Kiểm | Kết quả |
|---|---|
| `expo-splash-screen` `~0.29.24` (đúng SDK 52), khoá `splash` cũ đã bỏ, cấu hình chuyển vào `plugins` | ✅ `mobile/app.json`, `mobile/package.json` |
| Prebuild Android + iOS (bản sao trong scratchpad, đã xoá) | ✅ `Theme.App.SplashScreen` kế thừa `Theme.SplashScreen` và có `windowSplashScreenBackground=@color/splashscreen_background` (`#fff4f4`), `windowSplashScreenAnimatedIcon=@drawable/splashscreen_logo`, `postSplashScreenTheme=@style/AppTheme`. iOS sinh `SplashScreenBackground.colorset` và `SplashScreenLogo.imageset` |
| Logo trong mask của Android 12 | ✅ `splashscreen_logo.png` 1152 px (= 288 dp): ô đỏ dài khoảng 137 dp, điểm xa tâm nhất khoảng 336 px, nằm trong vòng 192 dp (bán kính 384 px), nên không bị cắt |
| `tsc` / `npm test` / `expo-doctor` | ✅ exit 0 / `# pass 7 # fail 0` / `18/18 checks passed` |
| Không còn thư mục `android/` hay `ios/` trong `mobile/` | ✅ |

Ghi chú: tin Telegram 62 nói có `hideAsync` trong `App.tsx`, nhưng code và report đều **không** có (`grep -i splash App.tsx` rỗng). Đúng như review đề xuất, plugin tự ẩn splash, nên không cần sửa gì.

S1 đóng. N1 (`userInterfaceStyle`) và N2 (nén `splash-icon.png`) để backlog. **APPROVED.**
