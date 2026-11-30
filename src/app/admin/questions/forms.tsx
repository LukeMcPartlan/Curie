"use client";
import { useActionState, useRef } from "react";
import { QuestionView, type QuestionData } from "@/components/QuestionView";
import { createQuestion, updateQuestion, uploadQuestionImage, type ActionResult } from "./actions";

export interface TopicOption { id: string; name: string; order: number }

export interface EditableQuestion {
  id: string;
  topicId: string;
  stem: string;
  choices: string[];
  answerIndex: number;
  active: boolean;
  source: string;
  sourceExam: string | null;
  sourceAdministration: string | null;
  sourceQuestionNumber: number | null;
  sourceUrl: string | null;
  explanation: string | null;
}

function Status({ s }: { s: ActionResult }) {
  if (s.error) return <p className="feedback bad small">{s.error}</p>;
  if (s.ok) return <p className="feedback good small">{s.ok}</p>;
  return null;
}

/** Fields shared by the add and edit forms. */
function QuestionFields({ q, topics, defaultTopicId }: { q?: EditableQuestion; topics: TopicOption[]; defaultTopicId?: string }) {
  return (
    <>
      <label>Topic</label>
      <select name="topicId" defaultValue={q?.topicId ?? defaultTopicId} required>
        {topics.map((t) => <option key={t.id} value={t.id}>{t.order + 1}. {t.name}</option>)}
      </select>
      <label>Question text <span className="muted small">(Markdown; math in $…$, e.g. $x^2 - 9$; tables with | pipes |)</span></label>
      <textarea name="stem" rows={4} style={{ width: "100%" }} defaultValue={q?.stem} required />
      <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))" }}>
        {[0, 1, 2, 3].map((i) => (
          <div key={i}>
            <label>Choice ({i + 1}) <span className="muted small">— leave blank if it&apos;s a picture</span></label>
            <input name={`choice${i + 1}`} defaultValue={q?.choices[i]} style={{ width: "100%" }} />
          </div>
        ))}
      </div>
      <div className="row" style={{ alignItems: "flex-end" }}>
        <div>
          <label>Correct answer</label>
          <select name="answer" defaultValue={q ? q.answerIndex + 1 : 1}>{[1, 2, 3, 4].map((n) => <option key={n} value={n}>({n})</option>)}</select>
        </div>
        <div>
          <label>Source</label>
          <select name="source" defaultValue={q?.source ?? "REGENTS"}>
            <option value="REGENTS">Regents exam</option>
            <option value="ORIGINAL">Original</option>
            <option value="AP_RELEASED">AP released</option>
          </select>
        </div>
        <div style={{ flex: 1, minWidth: 200 }}>
          <label>Exam</label>
          <input name="sourceExam" defaultValue={q?.sourceExam ?? "Regents Examination in Algebra I"} style={{ width: "100%" }} required />
        </div>
        <div>
          <label>Administration</label>
          <input name="sourceAdministration" defaultValue={q?.sourceAdministration ?? ""} placeholder="June 2025" required />
        </div>
        <div>
          <label>Question #</label>
          <input name="sourceQuestionNumber" type="number" min={1} style={{ width: 90 }} defaultValue={q?.sourceQuestionNumber ?? ""} required />
        </div>
      </div>
      <label>Link to the original exam (optional)</label>
      <input name="sourceUrl" type="url" defaultValue={q?.sourceUrl ?? ""} style={{ width: "100%" }} />
      <label>Explanation shown after practice answers (optional)</label>
      <textarea name="explanation" rows={2} style={{ width: "100%" }} defaultValue={q?.explanation ?? ""} />
    </>
  );
}

export function AddQuestionForm({ topics, defaultTopicId }: { topics: TopicOption[]; defaultTopicId?: string }) {
  const [state, action, pending] = useActionState<ActionResult, FormData>(createQuestion, {});
  return (
    <form action={action}>
      <QuestionFields topics={topics} defaultTopicId={defaultTopicId} />
      <Status s={state} />
      <button className="primary" disabled={pending} style={{ marginTop: 10 }}>Add question</button>
    </form>
  );
}

export function EditQuestionForm({ q, topics }: { q: EditableQuestion; topics: TopicOption[] }) {
  const [state, action, pending] = useActionState<ActionResult, FormData>(updateQuestion, {});
  return (
    <form action={action}>
      <input type="hidden" name="id" value={q.id} />
      <QuestionFields q={q} topics={topics} />
      <label className="check"><input type="checkbox" name="active" defaultChecked={q.active} /> Active (shown to students)</label>
      <Status s={state} />
      <button className="primary" disabled={pending}>Save changes</button>
    </form>
  );
}

export function UploadImageForm({ questionId }: { questionId: string }) {
  const [state, action, pending] = useActionState<ActionResult, FormData>(async (prev: ActionResult, fd: FormData) => {
    const r = await uploadQuestionImage(prev, fd);
    if (r.ok) formRef.current?.reset();
    return r;
  }, {});
  const formRef = useRef<HTMLFormElement>(null);
  return (
    <form action={action} ref={formRef} className="upload">
      <input type="hidden" name="questionId" value={questionId} />
      <div className="row">
        <input type="file" name="file" accept="image/png,image/jpeg,image/webp,image/gif" required aria-label="Image file" />
        <select name="slot" defaultValue="0" aria-label="Where the image goes">
          <option value="0">With the question</option>
          {[1, 2, 3, 4].map((n) => <option key={n} value={n}>On choice ({n})</option>)}
        </select>
      </div>
      <div className="row" style={{ marginTop: 6 }}>
        <input name="alt" required minLength={3} placeholder='Describe it, e.g. "Graph of a parabola opening up with vertex (2, −3)"' style={{ flex: 1, minWidth: 220 }} aria-label="Image description" />
        <button disabled={pending}>{pending ? "Uploading…" : "Add image"}</button>
      </div>
      <Status s={state} />
    </form>
  );
}

export function Preview({ q }: { q: QuestionData & { answerIndex: number } }) {
  return <QuestionView q={q} selected={null} onSelect={() => {}} reveal={{ correctIndex: q.answerIndex }} disabled />;
}
