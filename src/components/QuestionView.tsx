"use client";
import { Markdown } from "./Markdown";

export interface QuestionData {
  id: string;
  stem: string;
  choices: string[];
  imageUrl: string | null;
  citation: string;
}

export function QuestionView({
  q, selected, onSelect, reveal, disabled,
}: {
  q: QuestionData;
  selected: number | null;
  onSelect: (i: number) => void;
  /** After answering: which index is correct (practice) / was chosen-and-wrong. */
  reveal?: { correctIndex?: number; chosenWrong?: number };
  disabled?: boolean;
}) {
  return (
    <div>
      <div className="stem"><Markdown>{q.stem}</Markdown></div>
      {q.imageUrl && <img className="q-image" src={q.imageUrl} alt="Diagram for this question" />}
      {q.choices.map((c, i) => {
        const cls = [
          "choice",
          selected === i && !reveal ? "selected" : "",
          reveal?.correctIndex === i ? "right" : "",
          reveal?.chosenWrong === i ? "wrong" : "",
        ].join(" ");
        return (
          <button key={i} className={cls} disabled={disabled} onClick={() => onSelect(i)} aria-pressed={selected === i}>
            <strong>({i + 1})</strong>&nbsp; <Markdown inline>{c}</Markdown>
          </button>
        );
      })}
      <div className="citation">Source: {q.citation}</div>
    </div>
  );
}
