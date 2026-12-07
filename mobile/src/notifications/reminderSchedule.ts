/** Pure helpers for the daily study reminder (no native imports, so they can be tested in Node). */

export interface ReminderTime {
  hour: number;
  minute: number;
}

/** Parses "HH:MM" (24h, as stored by the backend). Returns null for anything else. */
export function parseReminderTime(value: string): ReminderTime | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(value.trim());
  if (!match) return null;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour > 23 || minute > 59) return null;
  return { hour, minute };
}

export function reminderContent(dueCount: number): { title: string; body: string } {
  return {
    title: "Đến giờ ôn tập rồi!",
    body:
      dueCount > 0
        ? `Bạn có ${dueCount} câu đến hạn ôn tập. Vài phút thôi để giữ chuỗi ngày học nhé.`
        : "Dành vài phút ôn lại kiến thức PHP & Laravel để giữ chuỗi ngày học nhé.",
  };
}
