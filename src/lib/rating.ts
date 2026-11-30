/**
 * Tutor aggregate rating (1–5 scale), combining three signals:
 *
 *  1. Student session reviews (1–5 stars), smoothed toward a prior so a tutor
 *     with one 5-star review doesn't outrank a tutor with fifty 4.9s.
 *  2. Reliability — held sessions vs. missed sessions (tutor no-shows). Each
 *     miss weighs more than one held session.
 *  3. Administrator assessments (1–5), averaged over the most recent few.
 *
 * Each signal is normalised to 0–1, combined with weights, and mapped back to
 * 1–5. Tune the constants below as the business learns what matters.
 */

export const RATING_CONFIG = {
  weights: { reviews: 0.5, admin: 0.3, reliability: 0.2 },
  reviewPriorMean: 4.0, // what we assume about a brand-new tutor
  reviewPriorWeight: 5, // ...worth this many reviews
  adminDefault: 3.0, // used until an admin has assessed the tutor
  adminRecentCount: 5,
  reliabilityPriorSessions: 5, // new tutors start as if they held 5 sessions
  missPenaltyMultiplier: 3, // one missed session counts like 3 sessions of evidence
};

export interface RatingInputs {
  reviewScores: number[]; // 1–5
  adminScores: number[]; // 1–5, newest first
  heldSessions: number; // COMPLETED + STUDENT_NO_SHOW (tutor showed up)
  missedSessions: number; // TUTOR_NO_SHOW
}

export interface RatingBreakdown {
  reviews: number; // 1–5 (smoothed)
  admin: number; // 1–5
  reliability: number; // 0–1
  aggregate: number; // 1–5
}

const toUnit = (score: number) => (score - 1) / 4;

export function computeRating(input: RatingInputs, cfg = RATING_CONFIG): RatingBreakdown {
  const n = input.reviewScores.length;
  const sum = input.reviewScores.reduce((a, b) => a + b, 0);
  const reviews =
    (cfg.reviewPriorMean * cfg.reviewPriorWeight + sum) / (cfg.reviewPriorWeight + n);

  const recentAdmin = input.adminScores.slice(0, cfg.adminRecentCount);
  const admin = recentAdmin.length
    ? recentAdmin.reduce((a, b) => a + b, 0) / recentAdmin.length
    : cfg.adminDefault;

  const held = input.heldSessions + cfg.reliabilityPriorSessions;
  const reliability = held / (held + cfg.missPenaltyMultiplier * input.missedSessions);

  const w = cfg.weights;
  const unit =
    (w.reviews * toUnit(reviews) + w.admin * toUnit(admin) + w.reliability * reliability) /
    (w.reviews + w.admin + w.reliability);

  const round = (x: number) => Math.round(x * 100) / 100;
  return {
    reviews: round(reviews),
    admin: round(admin),
    reliability: round(reliability),
    aggregate: round(1 + 4 * unit),
  };
}
