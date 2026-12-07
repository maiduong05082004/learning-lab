import * as Haptics from "expo-haptics";
import { Platform } from "react-native";

const supported = Platform.OS === "ios" || Platform.OS === "android";

/** A short success or error buzz after an answer is graded. Never throws: feedback must not break studying. */
export function answerFeedback(correct: boolean): void {
  if (!supported) return;
  Haptics.notificationAsync(
    correct ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Error
  ).catch(() => undefined);
}
