import { describe, expect, it } from "vitest";
import { computeRating } from "../src/lib/rating";

const base = { reviewScores: [], adminScores: [], heldSessions: 0, missedSessions: 0 };

describe("tutor rating", () => {
  it("gives new tutors a neutral starting score", () => {
    const r = computeRating(base);
    expect(r.aggregate).toBeGreaterThan(3);
    expect(r.aggregate).toBeLessThan(4.5);
  });
  it("many strong reviews beat one perfect review", () => {
    const one = computeRating({ ...base, reviewScores: [5], heldSessions: 1 });
    const many = computeRating({ ...base, reviewScores: Array(50).fill(4.9), heldSessions: 50 });
    expect(many.aggregate).toBeGreaterThan(one.aggregate);
  });
  it("missed sessions lower the score", () => {
    const good = computeRating({ ...base, heldSessions: 20 });
    const flaky = computeRating({ ...base, heldSessions: 20, missedSessions: 3 });
    expect(flaky.aggregate).toBeLessThan(good.aggregate);
  });
  it("admin assessments matter", () => {
    expect(computeRating({ ...base, adminScores: [5, 5] }).aggregate)
      .toBeGreaterThan(computeRating({ ...base, adminScores: [2, 2] }).aggregate);
  });
  it("stays within 1–5", () => {
    const best = computeRating({ reviewScores: Array(500).fill(5), adminScores: [5], heldSessions: 500, missedSessions: 0 });
    const worst = computeRating({ reviewScores: Array(500).fill(1), adminScores: [1], heldSessions: 0, missedSessions: 50 });
    expect(best.aggregate).toBeLessThanOrEqual(5);
    expect(worst.aggregate).toBeGreaterThanOrEqual(1);
  });
});
