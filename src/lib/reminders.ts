/**
 * Tutor session reminders.
 *
 *   24 hours before → email
 *   1 hour before   → email + text
 *   15 minutes before → email + text
 *
 * A cron calls the reminder job every few minutes. Each reminder has a window
 * that runs until the next, smaller reminder, so a late cron run never sends a
 * stale "tomorrow" reminder minutes before the session. Each (booking, reminder,
 * channel) is sent at most once (NotificationLog unique key).
 */

export type Channel = "EMAIL" | "SMS";

export const REMINDERS = [
  { kind: "REMINDER_24H", minutesBefore: 24 * 60, channels: ["EMAIL"] as Channel[] },
  { kind: "REMINDER_1H", minutesBefore: 60, channels: ["EMAIL", "SMS"] as Channel[] },
  { kind: "REMINDER_15M", minutesBefore: 15, channels: ["EMAIL", "SMS"] as Channel[] },
] as const;

export type ReminderKind = (typeof REMINDERS)[number]["kind"];

/** The reminder (if any) whose window contains `now` for a session starting at `startsAt`. */
export function dueReminder(startsAt: Date, now: Date) {
  const minsLeft = (startsAt.getTime() - now.getTime()) / 60_000;
  if (minsLeft <= 0) return null;
  for (let i = 0; i < REMINDERS.length; i++) {
    const r = REMINDERS[i];
    const nextBoundary = REMINDERS[i + 1]?.minutesBefore ?? 0;
    if (minsLeft <= r.minutesBefore && minsLeft > nextBoundary) return r;
  }
  return null;
}

export function timeUntilText(startsAt: Date, now: Date) {
  const mins = Math.max(0, Math.round((startsAt.getTime() - now.getTime()) / 60_000));
  if (mins < 60) return `in ${mins} minute${mins === 1 ? "" : "s"}`;
  const hours = Math.round(mins / 60);
  return `in ${hours} hour${hours === 1 ? "" : "s"}`;
}
