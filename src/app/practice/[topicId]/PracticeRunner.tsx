"use client";
import { useCallback, useEffect, useState } from "react";
import { QuestionView, type QuestionData } from "@/components/QuestionView";
import { Markdown } from "@/components/Markdown";

export function PracticeRunner({ topicId }: { topicId: string }) {
  const [q, setQ] = useState<QuestionData | null | undefined>(undefined);
  const [selected, setSelected] = useState<number | null>(null);
  const [result, setResult] = useState<null | { correct: boolean; answerIndex: number; explanation: string | null }>(null);
  const [score, setScore] = useState({ right: 0, total: 0 });

  const load = useCallback(async () => {
    setSelected(null); setResult(null);
    const d = await (await fetch(`/api/practice/next?topicId=${topicId}`)).json();
    setQ(d.question);
  }, [topicId]);
  useEffect(() => { load(); }, [load]);

  if (q === undefined) return <p className="muted">Loading…</p>;
  if (q === null) return <p className="muted">No practice questions for this topic yet.</p>;

  return (
    <div className="card">
      <div className="small muted" style={{ marginBottom: 8 }}>Score this session: {score.right}/{score.total}</div>
      <QuestionView
        q={q}
        selected={selected}
        onSelect={setSelected}
        disabled={!!result}
        reveal={result ? { correctIndex: result.answerIndex, chosenWrong: result.correct ? undefined : selected ?? undefined } : undefined}
      />
      {result && (
        <div className={`feedback ${result.correct ? "good" : "bad"}`}>
          {result.correct ? "Correct!" : `The correct answer is (${result.answerIndex + 1}).`}
          {result.explanation && <Markdown>{result.explanation}</Markdown>}
        </div>
      )}
      <div className="row" style={{ marginTop: 12 }}>
        {!result ? (
          <button
            className="primary"
            disabled={selected === null}
            onClick={async () => {
              const r = await fetch("/api/practice/answer", {
                method: "POST",
                body: JSON.stringify({ questionId: q.id, chosenIndex: selected }),
              });
              const d = await r.json();
              setResult(d);
              setScore((s) => ({ right: s.right + (d.correct ? 1 : 0), total: s.total + 1 }));
            }}
          >
            Check
          </button>
        ) : (
          <button className="primary" onClick={load}>Next question</button>
        )}
      </div>
    </div>
  );
}
