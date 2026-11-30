import { describe, expect, it } from "vitest";
import { applyEvent, EngineEvent, EngineState, isFinished, reviewTopicIndexes, startAssessment } from "../src/lib/assessment/engine";

let q = 0;
const right = (): EngineEvent => ({ type: "ANSWER", questionId: `q${q++}`, correct: true });
const wrong = (): EngineEvent => ({ type: "ANSWER", questionId: `q${q++}`, correct: false });
const run = (n: number, events: EngineEvent[]) => events.reduce(applyEvent, startAssessment(n));

describe("assessment engine", () => {
  it("advances one topic per correct answer and finishes", () => {
    const s = run(3, [right(), right(), right()]);
    expect(isFinished(s)).toBe(true);
    expect(s.statuses).toEqual(["PASSED", "PASSED", "PASSED"]);
    expect(reviewTopicIndexes(s)).toEqual([]);
  });

  it("one wrong answer gives another question from the same topic", () => {
    const s = run(3, [wrong()]);
    expect(s.current).toBe(0);
    expect(s.wrongThisVisit).toBe(1);
    expect(run(3, [wrong(), right()]).current).toBe(1);
  });

  it("two wrong marks review and steps back to the prior topic", () => {
    const s = run(4, [right(), right(), wrong(), wrong()]);
    expect(s.statuses[2]).toBe("NEEDS_REVIEW");
    expect(s.current).toBe(1); // back to prior topic
    // Prior topic re-checked correctly → confirmed, skip the review topic, continue at 3
    const s2 = applyEvent(s, right());
    expect(s2.statuses[1]).toBe("CONFIRMED");
    expect(s2.current).toBe(3);
  });

  it("failing the re-check cascades further back", () => {
    const s = run(4, [right(), right(), wrong(), wrong(), wrong(), wrong()]);
    expect(s.statuses.slice(0, 3)).toEqual(["PASSED", "NEEDS_REVIEW", "NEEDS_REVIEW"]);
    expect(s.current).toBe(0);
  });

  it("two wrong on the first topic moves forward", () => {
    const s = run(3, [wrong(), wrong()]);
    expect(s.statuses[0]).toBe("NEEDS_REVIEW");
    expect(s.current).toBe(1);
  });

  it("flagging marks the topic and moves forward", () => {
    const s = run(3, [right(), { type: "FLAG" }]);
    expect(s.statuses[1]).toBe("FLAGGED");
    expect(s.current).toBe(2);
    expect(reviewTopicIndexes(applyEvent(s, right()))).toEqual([1]);
  });

  it("skips topics with no questions", () => {
    const s = run(2, [{ type: "NO_QUESTIONS" }, right()]);
    expect(s.statuses).toEqual(["SKIPPED", "PASSED"]);
    expect(isFinished(s)).toBe(true);
  });

  it("always terminates, even for an all-wrong student", () => {
    let s: EngineState = startAssessment(15);
    let steps = 0;
    while (!isFinished(s) && steps < 1000) { s = applyEvent(s, wrong()); steps++; }
    expect(isFinished(s)).toBe(true);
    expect(s.statuses.every((x) => x === "NEEDS_REVIEW")).toBe(true);
  });

  it("terminates under random answers", () => {
    for (let trial = 0; trial < 500; trial++) {
      let s: EngineState = startAssessment(12);
      let steps = 0;
      while (!isFinished(s)) {
        const r = Math.random();
        s = applyEvent(s, r < 0.05 ? { type: "FLAG" } : { type: "ANSWER", questionId: `x${steps}`, correct: r < 0.55 });
        if (++steps > 100) throw new Error("did not terminate");
      }
      expect(s.statuses.includes("UNSEEN")).toBe(false);
    }
  });
});
