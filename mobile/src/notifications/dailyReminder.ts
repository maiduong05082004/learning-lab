import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { parseReminderTime, reminderContent } from "./reminderSchedule";

const REMINDER_ID = "daily-review-reminder";
const ANDROID_CHANNEL_ID = "study-reminders";

const supported = Platform.OS === "ios" || Platform.OS === "android";

export interface ReminderSettings {
  enabled: boolean;
  time: string;
  dueCount: number;
}

if (supported) {
  // A reminder that fires while the app is open is still shown as a banner.
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

async function ensureAndroidChannel(): Promise<void> {
  if (Platform.OS !== "android") return;
  // Android 13+ only shows the permission prompt once a channel exists.
  await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL_ID, {
    name: "Nhắc ôn tập",
    importance: Notifications.AndroidImportance.DEFAULT,
  });
}

async function hasPermission(mayPrompt: boolean): Promise<boolean> {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!mayPrompt || !current.canAskAgain) return false;
  const requested = await Notifications.requestPermissionsAsync();
  return requested.granted;
}

// Calls run one after another so a cancel from one call never lands between another's cancel and schedule.
let queue: Promise<unknown> = Promise.resolve();

/**
 * Makes the OS schedule match the user's settings: one repeating daily notification at
 * `time`, or none when disabled. `mayPrompt` allows asking for permission; pass it only right
 * after a user action (saving settings, finishing a study answer), never on app launch.
 * Resolves to whether a reminder is now scheduled.
 */
export function syncDailyReminder(settings: ReminderSettings, mayPrompt: boolean): Promise<boolean> {
  const run = queue.then(() => applyReminder(settings, mayPrompt));
  queue = run.catch(() => undefined);
  return run;
}

async function applyReminder(settings: ReminderSettings, mayPrompt: boolean): Promise<boolean> {
  if (!supported) return false;

  await Notifications.cancelScheduledNotificationAsync(REMINDER_ID);
  const time = parseReminderTime(settings.time);
  if (!settings.enabled || !time) return false;

  await ensureAndroidChannel();
  if (!(await hasPermission(mayPrompt))) return false;

  await Notifications.scheduleNotificationAsync({
    identifier: REMINDER_ID,
    content: reminderContent(settings.dueCount),
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: time.hour,
      minute: time.minute,
      channelId: ANDROID_CHANNEL_ID,
    },
  });
  return true;
}
