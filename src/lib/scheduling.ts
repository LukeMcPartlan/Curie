/**
 * Pure scheduling helpers: turning weekly availability into concrete slots and
 * choosing a tutor for a slot. Database access lives in src/lib/booking.ts.
 */
import { DateTime } from "luxon";

export const SESSION_MINUTES = Number(process.env.SESSION_MINUTES ?? 60);
export const SLOT_STEP_MINUTES = 30; // sessions may start on the hour or half hour
export const MIN_LEAD_HOURS = Number(process.env.MIN_LEAD_HOURS ?? 12);
export const BOOKING_HORIZON_DAYS = 21;

export interface WeeklyRule {
  dayOfWeek: number; // ISO 1=Mon … 7=Sun
  startMinute: number;
  endMinute: number;
}

export interface Interval {
  start: Date;
  end: Date;
}

/** All session start times (UTC) inside a tutor's weekly availability. */
export function slotsFromRules(
  rules: WeeklyRule[],
  timezone: string,
  from: Date,
  to: Date,
  sessionMinutes = SESSION_MINUTES,
): Date[] {
  const out: Date[] = [];
  let day = DateTime.fromJSDate(from, { zone: timezone }).startOf("day");
  const end = DateTime.fromJSDate(to, { zone: timezone });
  while (day <= end) {
    for (const r of rules) {
      if (r.dayOfWeek !== day.weekday) continue;
      for (let m = r.startMinute; m + sessionMinutes <= r.endMinute; m += SLOT_STEP_MINUTES) {
        // Use set() so DST transitions resolve to real local wall-clock times.
        const start = day.set({ hour: Math.floor(m / 60), minute: m % 60 });
        const js = start.toJSDate();
        if (js >= from && js < to) out.push(js);
      }
    }
    day = day.plus({ days: 1 });
  }
  return out.sort((a, b) => a.getTime() - b.getTime());
}

export function overlaps(a: Interval, b: Interval): boolean {
  return a.start < b.end && b.start < a.end;
}

export function isFree(start: Date, busy: Interval[], sessionMinutes = SESSION_MINUTES): boolean {
  const slot = { start, end: new Date(start.getTime() + sessionMinutes * 60_000) };
  return !busy.some((b) => overlaps(slot, b));
}

export interface TutorCandidate {
  id: string;
  aggregateRating: number;
  upcomingSessionCount: number;
}

/**
 * Highest aggregate rating wins. Ties go to the tutor with fewer upcoming
 * sessions (spreads work), then a stable id order.
 */
export function pickBestTutor<T extends TutorCandidate>(candidates: T[]): T | null {
  if (!candidates.length) return null;
  return [...candidates].sort(
    (a, b) =>
      b.aggregateRating - a.aggregateRating ||
      a.upcomingSessionCount - b.upcomingSessionCount ||
      a.id.localeCompare(b.id),
  )[0];
}
