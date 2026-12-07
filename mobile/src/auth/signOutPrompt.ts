export interface SignOutPromptConfig {
  kind: "guest" | "registered";
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  keepProgressLabel?: string;
}

/**
 * Decides which confirmation / warning prompt to show when the user taps
 * "Đăng xuất / Đổi tài khoản". Pure function so it can be unit-tested in Node.
 */
export function getSignOutPromptConfig(isGuest: boolean): SignOutPromptConfig {
  if (isGuest) {
    return {
      kind: "guest",
      title: "Tài khoản khách chưa lưu, đăng xuất sẽ mất tiến độ",
      message:
        "Bạn đang dùng tài khoản khách. Nếu đăng xuất hoặc đổi tài khoản ngay bây giờ, toàn bộ XP, chuỗi ngày học và câu hỏi đã tạo sẽ không thể khôi phục. Tài khoản khách sẽ bị xoá khỏi máy chủ.",
      keepProgressLabel: "Tạo tài khoản để giữ",
      confirmLabel: "Vẫn đăng xuất",
      cancelLabel: "Huỷ",
    };
  }

  return {
    kind: "registered",
    title: "Đăng xuất / Đổi tài khoản?",
    message:
      "Phiên đăng nhập hiện tại sẽ kết thúc. Bạn có thể đăng nhập lại bất cứ lúc nào bằng email và mật khẩu.",
    confirmLabel: "Đăng xuất",
    cancelLabel: "Huỷ",
  };
}
