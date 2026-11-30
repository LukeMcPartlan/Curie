/**
 * Adaptive placement assessment — pure state machine (no database access).
 *
 * Topics are ordered 0..n-1 from the start of the course to the end.
 *
 * Rules:
 *  - Start at the first topic.
 *  - Correct answer  → the topic is passed; move to the next unresolved topic.
 *  - Wrong answer    → ask another question from the same topic.
 *  - Second wrong on the same topic visit → mark the topic NEEDS_REVIEW and step
 *    BACK to the prior topic, to check whether a prerequisite is the real gap.
 *  - The student may flag the current topic at any time → NEEDS_REVIEW, and the
 *    assessment moves forward.
 *  - If a topic runs out of questions, it is marked SKIPPED and we move forward.
 *
 * Guarantees termination:
 *  - Stepping back only targets topics that were PASSED exactly once. A correct
 *    answer on a re-check promotes PASSED → CONFIRMED, which is never revisited.
 *  - Every transition moves a topic forward in UNSEEN → PASSED → CONFIRMED, or
 *    into a terminal state (NEEDS_REVIEW, SKIPPED), so the run is finite
 *    (at most 2 resolutions per topic).
 *  - When stepping back finds no re-checkable prior topic, we move forward.
 */

export type TopicStatus =
  | "UNSEEN"
  | "PASSED" // answered correctly once
  | "CONFIRMED" // passed, then re-checked correctly after a later topic failed
  | "NEEDS_REVIEW"
  | "FLAGGED"
  | "SKIPPED"; // no questions available

export interface EngineState {
  topicCount: number;
  statuses: TopicStatus[];
  /** Index of the topic currently being asked, or null when finished. */
  current: number | null;
  /** Wrong answers during the current visit to the current topic. */
  wrongThisVisit: number;
  /** Question ids already served (never repeat within one assessment). */
  servedQuestionIds: string[];
}

export type EngineEvent =
  | { type: "ANSWER"; questionId: string; correct: boolean }
  | { type: "FLAG" }
  | { type: "NO_QUESTIONS" };

export const WRONG_ANSWERS_BEFORE_REVIEW = 2;

export function startAssessment(topicCount: number): EngineState {
  return {
    topicCount,
    statuses: Array<TopicStatus>(topicCount).fill("UNSEEN"),
    current: topicCount > 0 ? 0 : null,
    wrongThisVisit: 0,
    servedQuestionIds: [],
  };
}

export function isFinished(state: EngineState): boolean {
  return state.current === null;
}

function nextUnseenAfter(statuses: TopicStatus[], from: number): number | null {
  for (let i = from + 1; i < statuses.length; i++) {
    if (statuses[i] === "UNSEEN") return i;
  }
  // Nothing ahead; pick up any earlier unseen topic (possible after jumps).
  for (let i = 0; i <= from && i < statuses.length; i++) {
    if (statuses[i] === "UNSEEN") return i;
  }
  return null;
}

function recheckableBefore(statuses: TopicStatus[], from: number): number | null {
  for (let i = from - 1; i >= 0; i--) {
    if (statuses[i] === "PASSED") return i;
  }
  return null;
}

function moveTo(state: EngineState, next: number | null): EngineState {
  return { ...state, current: next, wrongThisVisit: 0 };
}

export function applyEvent(state: EngineState, event: EngineEvent): EngineState {
  if (state.current === null) return state;
  const cur = state.current;
  const statuses = [...state.statuses];
  const served =
    event.type === "ANSWER"
      ? [...state.servedQuestionIds, event.questionId]
      : state.servedQuestionIds;
  const base: EngineState = { ...state, statuses, servedQuestionIds: served };

  switch (event.type) {
    case "FLAG": {
      statuses[cur] = "FLAGGED";
      return moveTo(base, nextUnseenAfter(statuses, cur));
    }

    case "NO_QUESTIONS": {
      // A re-check that runs dry keeps its earlier PASSED result.
      if (statuses[cur] === "UNSEEN") statuses[cur] = "SKIPPED";
      else if (statuses[cur] === "PASSED") statuses[cur] = "CONFIRMED";
      return moveTo(base, nextUnseenAfter(statuses, cur));
    }

    case "ANSWER": {
      if (event.correct) {
        statuses[cur] = statuses[cur] === "PASSED" ? "CONFIRMED" : "PASSED";
        return moveTo(base, nextUnseenAfter(statuses, cur));
      }
      const wrong = state.wrongThisVisit + 1;
      if (wrong < WRONG_ANSWERS_BEFORE_REVIEW) {
        return { ...base, wrongThisVisit: wrong }; // try another from this topic
      }
      statuses[cur] = "NEEDS_REVIEW";
      const back = recheckableBefore(statuses, cur);
      return moveTo(base, back ?? nextUnseenAfter(statuses, cur));
    }
  }
}

/** Topics the student should review, in course order. */
export function reviewTopicIndexes(state: EngineState): number[] {
  return state.statuses.flatMap((s, i) =>
    s === "NEEDS_REVIEW" || s === "FLAGGED" ? [i] : [],
  );
}
