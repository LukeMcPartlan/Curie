import { describe, expect, it } from "vitest";
import { showsMastery, topicMastery } from "../src/lib/mastery";
import { categoryStats, type CompletedSession } from "../src/lib/tutor-stats";
import { dueReminder, timeUntilText } from "../src/lib/reminders";
import { capDuration, formatDuration } from "../src/lib/time";

describe("topic squares", () => {
  const T = true, F = false;
  it("blank when nothing has happened", () => {
    expect(topicMastery({ openReview: false, recent: [] })).toBe("blank");
  });
  it("green after 4 of the last 5 correct, even if it was flagged", () => {
    expect(topicMastery({ openReview: true, recent: [T, T, F, T, T, F, F] })).toBe("green");
    expect(showsMastery([T, T, F, T, T])).toBe(true);
  });
  it("red when flagged/missed and not yet mastered", () => {
    expect(topicMastery({ openReview: true, recent: [T, T] })).toBe("red");
    expect(topicMastery({ assessmentStatus: "NEEDS_REVIEW", openReview: true, recent: [F, F] })).toBe("red");
  });
  it("red when struggling in practice", () => {
    expect(topicMastery({ openReview: false, recent: [F, F, T] })).toBe("red");
  });
  it("green when passed in the assessment with no contrary evidence", () => {
    expect(topicMastery({ assessmentStatus: "PASSED", openReview: false, recent: [T] })).toBe("green");
  });
  it("yellow while working on it", () => {
    expect(topicMastery({ openReview: false, recent: [T, F] })).toBe("yellow");
    expect(topicMastery({ assessmentStatus: "PASSED", openReview: false, recent: [T, F, T, F] })).toBe("yellow");
  });
});

describe("tutor stats", () => {
  const sessions = (n: number, category = "Algebra I (Regents)"): CompletedSession[] =>
    Array.from({ length: n }, (_, i) => ({
      id: `${category}-${i}`, category, startsAt: new Date(2026, 0, i + 1),
      rating: i % 2 ? 5 : 4, comment: i < 3 ? `comment ${i}` : null,
    }));

  it("hides the average until 10 sessions", () => {
    const [s] = categoryStats(sessions(9));
    expect(s).toMatchObject({ completed: 9, released: 0, nextUpdateIn: 1, average: null, feedback: [] });
  });
  it("publishes the first block of 10 and holds it until 20", () => {
    const [s10] = categoryStats(sessions(10));
    expect(s10).toMatchObject({ released: 10, average: 4.5, reviewCount: 10, nextUpdateIn: 10 });
    expect(s10.feedback.sort()).toEqual(["comment 0", "comment 1", "comment 2"]);
    const all = sessions(19); all[18].rating = 1; // a new bad review doesn't show until session 20
    expect(categoryStats(all)[0].average).toBe(4.5);
  });
  it("splits by category", () => {
    const s = categoryStats([...sessions(12, "Geometry (Regents)"), ...sessions(3, "AP Calculus AB")]);
    expect(s.map((c) => [c.category, c.completed])).toEqual([["Geometry (Regents)", 12], ["AP Calculus AB", 3]]);
  });
});

describe("tutor reminders", () => {
  const start = new Date("2026-12-10T21:00:00Z");
  const at = (minsBefore: number) => new Date(start.getTime() - minsBefore * 60_000);
  it("24h email, then 1h email+text, then 15m email+text", () => {
    expect(dueReminder(start, at(24 * 60 + 5))).toBeNull();
    expect(dueReminder(start, at(24 * 60))?.kind).toBe("REMINDER_24H");
    expect(dueReminder(start, at(61))?.kind).toBe("REMINDER_24H");
    expect(dueReminder(start, at(60))?.kind).toBe("REMINDER_1H");
    expect(dueReminder(start, at(60))?.channels).toEqual(["EMAIL", "SMS"]);
    expect(dueReminder(start, at(15))?.kind).toBe("REMINDER_15M");
    expect(dueReminder(start, at(1))?.kind).toBe("REMINDER_15M");
    expect(dueReminder(start, at(0))).toBeNull();
  });
  it("describes the time left", () => {
    expect(timeUntilText(start, at(15))).toBe("in 15 minutes");
    expect(timeUntilText(start, at(24 * 60))).toBe("in 24 hours");
  });
});

describe("time on task", () => {
  it("caps idle time and formats totals", () => {
    expect(capDuration(30_000)).toBe(30_000);
    expect(capDuration(60 * 60_000)).toBe(5 * 60_000);
    expect(capDuration(-1)).toBeNull();
    expect(capDuration("abc")).toBeNull();
    expect(formatDuration(3725)).toBe("1 h 2 min");
    expect(formatDuration(20)).toBe("under 1 min");
  });
});

import { jobHealth } from "../src/lib/cron-log";
describe("scheduled job health", () => {
  const now = new Date("2026-12-10T12:00:00Z");
  const ago = (m: number, ok = true) => ({ startedAt: new Date(now.getTime() - m * 60_000), ok });
  it("judges the 5-minute timer", () => {
    expect(jobHealth([], now)).toBe("never");
    expect(jobHealth([ago(3), ago(8)], now)).toBe("healthy");
    expect(jobHealth([ago(25)], now)).toBe("late");
    expect(jobHealth([ago(2, false)], now)).toBe("failing");
  });
});
