/**
 * Topic square colours on the student dashboard.
 *
 *   green  — mastered: 4+ of the last 5 answers correct, or passed in the
 *            assessment with nothing since that says otherwise
 *   red    — needs review: missed/flagged in the assessment and not yet
 *            mastered in practice, or under 50% on the last 3+ answers
 *   yellow — working on it: some answers, not yet mastered
 *   blank  — not started
 *
 * Answers from the assessment and from practice both count, newest first.
 */
import type { TopicStatus } from "./assessment/engine";

export type Mastery = "green" | "yellow" | "red" | "blank";

export const MASTERY_WINDOW = 5;
export const MASTERY_CORRECT = 4;

export interface TopicEvidence {
  assessmentStatus?: TopicStatus;
  openReview: boolean;
  /** Most recent answers on this topic, newest first. */
  recent: boolean[];
}

export function topicMastery(e: TopicEvidence): Mastery {
  const last = e.recent.slice(0, MASTERY_WINDOW);
  const right = last.filter(Boolean).length;
  if (last.length >= MASTERY_CORRECT && right >= MASTERY_CORRECT) return "green";
  if (e.openReview) return "red";
  if (last.length >= 3 && right / last.length < 0.5) return "red";
  const passed = e.assessmentStatus === "PASSED" || e.assessmentStatus === "CONFIRMED";
  if (passed && (last.length === 0 || right / last.length >= 0.7)) return "green";
  if (last.length > 0 || passed) return "yellow";
  return "blank";
}

/** True when recent practice shows mastery, so an open review flag can be cleared. */
export function showsMastery(recent: boolean[]) {
  const last = recent.slice(0, MASTERY_WINDOW);
  return last.length >= MASTERY_CORRECT && last.filter(Boolean).length >= MASTERY_CORRECT;
}

export const MASTERY_LABEL: Record<Mastery, string> = {
  green: "Mastered",
  yellow: "In progress",
  red: "Needs review",
  blank: "Not started",
};
