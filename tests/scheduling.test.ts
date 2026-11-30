import { describe, expect, it } from "vitest";
import { isFree, pickBestTutor, slotsFromRules } from "../src/lib/scheduling";

describe("slotsFromRules", () => {
  it("creates hourly sessions on 30-minute steps in the tutor's timezone", () => {
    // Monday 2026-12-07, 4pm–6pm New York (EST, UTC-5)
    const slots = slotsFromRules(
      [{ dayOfWeek: 1, startMinute: 16 * 60, endMinute: 18 * 60 }],
      "America/New_York",
      new Date("2026-12-07T00:00:00Z"),
      new Date("2026-12-08T12:00:00Z"),
      60,
    );
    expect(slots.map((d) => d.toISOString())).toEqual([
      "2026-12-07T21:00:00.000Z", "2026-12-07T21:30:00.000Z", "2026-12-07T22:00:00.000Z",
    ]);
  });
});

describe("isFree", () => {
  it("rejects overlapping bookings", () => {
    const busy = [{ start: new Date("2026-12-07T21:00:00Z"), end: new Date("2026-12-07T22:00:00Z") }];
    expect(isFree(new Date("2026-12-07T21:30:00Z"), busy, 60)).toBe(false);
    expect(isFree(new Date("2026-12-07T22:00:00Z"), busy, 60)).toBe(true);
    expect(isFree(new Date("2026-12-07T20:00:00Z"), busy, 60)).toBe(true);
  });
});

describe("pickBestTutor", () => {
  it("picks highest rating, breaking ties by lighter load", () => {
    const t = pickBestTutor([
      { id: "a", aggregateRating: 4.2, upcomingSessionCount: 0 },
      { id: "b", aggregateRating: 4.8, upcomingSessionCount: 9 },
      { id: "c", aggregateRating: 4.8, upcomingSessionCount: 2 },
    ]);
    expect(t?.id).toBe("c");
    expect(pickBestTutor([])).toBeNull();
  });
});
