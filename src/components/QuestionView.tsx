"use client";
import { Markdown } from "./Markdown";
import type { PublicImage, SlottedImages } from "@/lib/question-images";

export interface QuestionData {
  id: string;
  stem: string;
  choices: string[];
  images: SlottedImages;
  citation: string;
}

function Img({ img }: { img: PublicImage }) {
  return (
    <img
      className="q-image"
      src={img.url}
      alt={img.alt}
      width={img.width ?? undefined}
      height={img.height ?? undefined}
      loading="lazy"
    />
  );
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
  // When answer choices are pictures (e.g. four graphs), lay them out 2×2 like the printed exam.
  const pictureChoices = q.images.choices.some((c) => c.length > 0);
  return (
    <div>
      <div className="stem"><Markdown>{q.stem}</Markdown></div>
      {q.images.stem.length > 0 && (
        <div className="q-figures">{q.images.stem.map((img) => <Img key={img.url} img={img} />)}</div>
      )}
      <div className={pictureChoices ? "choices picture" : "choices"}>
        {q.choices.map((c, i) => {
          const cls = [
            "choice",
            selected === i && !reveal ? "selected" : "",
            reveal?.correctIndex === i ? "right" : "",
            reveal?.chosenWrong === i ? "wrong" : "",
          ].join(" ");
          return (
            <button key={i} className={cls} disabled={disabled} onClick={() => onSelect(i)} aria-pressed={selected === i}>
              <strong>({i + 1})</strong>&nbsp; {c.trim() && <Markdown inline>{c}</Markdown>}
              {q.images.choices[i]?.map((img) => <Img key={img.url} img={img} />)}
            </button>
          );
        })}
      </div>
      <div className="citation">Source: {q.citation}</div>
    </div>
  );
}
