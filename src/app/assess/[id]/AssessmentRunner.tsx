"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { QuestionView } from "@/components/QuestionView";
import type { PublicQuestion } from "@/lib/assessment/service";

interface View {
  id: string;
  courseName: string;
  courseSlug: string;
  done: boolean;
  question: PublicQuestion | null;
}

export function AssessmentRunner({ assessmentId }: { assessmentId: string }) {
  const [view, setView] = useState<View | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<null | { correct: boolean; next: View }>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const shownAt = useRef(Date.now());
  const qid = view?.question?.id;
  useEffect(() => { shownAt.current = Date.now(); }, [qid]);

  useEffect(() => {
    fetch(`/api/assessments/${assessmentId}`).then(async (r) => {
      const d = await r.json();
      if (r.ok) setView(d);
      else setError(d.error);
    });
  }, [assessmentId]);

  async function post(path: string, body?: object) {
    setBusy(true);
    const r = await fetch(`/api/assessments/${assessmentId}/${path}`, {
      method: "POST",
      body: body ? JSON.stringify(body) : undefined,
    });
    const d = await r.json();
    setBusy(false);
    if (!r.ok) { setError(d.error); return null; }
    return d;
  }

  if (error) return <p className="feedback bad">{error}</p>;
  if (!view) return <p className="muted">Loading…</p>;

  if (view.done && !feedback) {
    return (
      <div className="card">
        <h1>Assessment complete</h1>
        <p>Your results are ready — see which topics to review, then practice or book a tutor.</p>
        <Link className="btn primary" href={`/courses/${view.courseSlug}`}>See my results</Link>
      </div>
    );
  }

  const q = view.question!;
  const pct = Math.round(((q.topicNumber - 1) / q.topicCount) * 100);

  return (
    <>
      <div className="small muted">{view.courseName} — Topic {q.topicNumber} of {q.topicCount}: <strong>{q.topicName}</strong></div>
      <div className="progress"><div style={{ width: `${pct}%` }} /></div>
      <div className="card">
        <QuestionView q={q} selected={selected} onSelect={setSelected} disabled={busy || !!feedback} />
        {feedback && (
          <div className={`feedback ${feedback.correct ? "good" : "bad"}`}>
            {feedback.correct ? "Correct! Moving on." : "Not quite."}
          </div>
        )}
        <div className="row" style={{ marginTop: 12 }}>
          {!feedback ? (
            <>
              <button
                className="primary"
                disabled={selected === null || busy}
                onClick={async () => {
                  const d = await post("answer", { questionId: q.id, chosenIndex: selected, durationMs: Date.now() - shownAt.current });
                  if (d) setFeedback(d);
                }}
              >
                Submit answer
              </button>
              <button
                disabled={busy}
                title="Mark this topic as one you want help with, and move on"
                onClick={async () => {
                  const d = await post("flag");
                  if (d) { setView(d.next); setSelected(null); }
                }}
              >
                Flag this topic for review
              </button>
            </>
          ) : (
            <button
              className="primary"
              onClick={() => { setView(feedback.next); setFeedback(null); setSelected(null); }}
            >
              {feedback.next.done ? "Finish" : "Next question"}
            </button>
          )}
        </div>
      </div>
    </>
  );
}
