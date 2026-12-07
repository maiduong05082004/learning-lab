# Review HF4: đăng xuất thật + cảnh báo khách

- Reviewer: Claude · Ngày: 2026-12-07
- Kết luận: **CHANGES REQUESTED**: 0 MUST, 2 SHOULD, 1 NIT. Luồng chính chạy đúng.

## Đã tự kiểm

| Hạng mục | Kết quả |
|---|---|
| `mobile npx tsc --noEmit`, `npm test` | OK, `# pass 21 / # fail 0` (có 5 test `signOutPrompt`) |
| `web npx tsc --noEmit -p .`, `npm run build` | OK |
| Web, chạy thật bằng Chrome headless (khách): Profile → "Đăng xuất / Đổi tài khoản" | Dialog hiện "Tài khoản khách chưa lưu, đăng xuất sẽ mất tiến độ…" kèm "Tạo tài khoản để giữ" / "Vẫn đăng xuất"; bấm "Vẫn đăng xuất" thì token bị xoá khỏi `localStorage` và app về màn đăng nhập toàn màn hình (không thanh tab, không nút "Quay lại") |
| Mobile `handleSignOut` | Xoá token, huỷ nhắc (`syncDailyReminder` tắt), reset `reminderPromptedRef`, về `signedOut`. `onAuthenticated` chờ lưu token xong mới `refreshProfile` |
| Thứ tự nhánh web: `signedOut` đứng trước `bootError \|\| !user` | Đúng, nên không rơi vào màn lỗi kết nối khi `user = null` |

## SHOULD

**S1. Còn code chết sau khi bỏ màn đăng nhập lồng trong Profile.** Không còn chỗ nào chuyển sang subview `"auth"`, nhưng vẫn còn:
- nhánh `{profileSubView === "auth" && (<AuthView upgradeGuest … />)}` ở `web/src/App.tsx:198`;
- nhánh `{subView === "auth" && …}` ở `mobile/App.tsx:323`;
- giá trị `"auth"` trong `ProfileSubView` (`web/src/types/index.ts:2`, `mobile/src/types/index.ts:2`).

Prop `upgradeGuest` của `AuthView`/`AuthScreen` chỉ được dùng ở hai nhánh này nên cũng thành code chết. AGENTS.md: "Không để code chết".
- Tái hiện: `grep -n '"auth"' web/src/App.tsx mobile/App.tsx`, rồi tìm nơi gọi `setProfileSubView("auth")` / `setSubView("auth")`: không còn chỗ nào.
- Sửa: xoá hai nhánh, giá trị `"auth"` trong type (cả hai bản), và prop `upgradeGuest` cùng dòng gợi ý đi kèm trong `AuthView`/`AuthScreen`. Nhớ kiểm `mobile/src/navigation/backNavigation.ts` và test của nó.

**S2. Khách chọn "Vẫn đăng xuất" thì tài khoản khách vẫn nằm trên server.** Sau đăng xuất, không ai vào lại được tài khoản đó (không có mật khẩu), nhưng dữ liệu còn tới 7/90 ngày, chờ cron dọn.
- Tái hiện (web dev, Chrome headless): đăng xuất khách xong, DB vẫn còn khách đó.
- Sửa: với khách, gọi `DELETE /api/auth/me` (khách không cần mật khẩu) trước khi xoá token. Lỗi mạng thì vẫn đăng xuất ở máy; cron sẽ dọn sau. Thêm một câu vào cảnh báo, vd. "Tài khoản khách sẽ bị xoá khỏi máy chủ." Ít dữ liệu thừa hơn và khớp lời hứa "không thể khôi phục".

## NIT

**N1.** `isGuestEmail` (`mobile/src/auth/signOutPrompt.ts`) lặp lại quy tắc email khách của backend, trong khi `user.is_guest` đã do server trả về. Chỉ dùng `is_guest` để có một nguồn sự thật duy nhất: nếu domain khách đổi thì không phải sửa hai chỗ.

## Ghi chú cho chủ phase

Bản web đang chạy ở https://nhomkinhphuonghong.com/learn/ đã gồm HF4 (lỗi đóng gói của Claude trong P5b, xem `docs/reports/P5b.md`). Phần sửa S1/S2 sẽ lên ở lần deploy sau.

## Re-review fix round 1 (Claude, 2026-12-07): **APPROVED**

| Mục | Kết quả tự kiểm |
|---|---|
| S1 | `grep -rn '"auth"\|upgradeGuest\|isGuestEmail\|onCancel' web/src mobile/src mobile/App.tsx mobile/tests` chỉ còn hàm API `upgradeGuest` (đúng, đó là API nâng cấp khách). Nhánh, type và prop chết đã được xoá ✅ |
| S2 | Chrome headless trên web dev: khách → Profile → "Đăng xuất / Đổi tài khoản" → "Vẫn đăng xuất". Thứ tự gọi `DELETE /api/auth/me`, sau đó token bị xoá; dùng lại token cũ gọi `GET /api/auth/me` nhận **401**, tức khách đã bị xoá trên server. Dialog có câu "Tài khoản khách sẽ bị xoá khỏi máy chủ." ✅ Đường xoá tài khoản từ Settings truyền `false` nên không gọi DELETE hai lần ✅ |
| N1 | `getSignOutPromptConfig(isGuest)` chỉ dựa vào `user.is_guest` ✅ |
| Lệnh | web `tsc` + `npm run build` OK; mobile `tsc` OK, `npm test` `# pass 18 / # fail 0` (bỏ 3 test `isGuestEmail` cùng với hàm) |

NIT mới, không chặn, đưa vào backlog:
- **N2.** Lệnh DELETE "best-effort" không có thời hạn (`web/src/App.tsx:75`, `mobile/App.tsx:157`; client không có timeout). Khi mạng treo, người dùng bấm "Vẫn đăng xuất" thì dialog đóng nhưng app vẫn ở màn Profile, không có phản hồi gì cho tới khi `fetch` hết hạn. Gợi ý: `Promise.race` với khoảng 5 giây, hoặc đăng xuất ở máy trước rồi gửi DELETE ở nền.
