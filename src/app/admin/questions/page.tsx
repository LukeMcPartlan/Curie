import Link from "next/link";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/session";
import { citationFor } from "@/lib/assessment/service";
import { groupImages, imageMetaSelect } from "@/lib/question-images";
import { deleteQuestionImage, updateImageAlt } from "./actions";
import { AddQuestionForm, EditQuestionForm, Preview, UploadImageForm } from "./forms";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 25;
const slotName = (s: number) => (s === 0 ? "With the question" : `Choice (${s})`);

export default async function QuestionsAdmin({ searchParams }: {
  searchParams: Promise<{ course?: string; topic?: string; page?: string; missing?: string }>;
}) {
  await requireRole("ADMIN");
  const sp = await searchParams;
  const courses = await db.course.findMany({
    orderBy: [{ kind: "desc" }, { name: "asc" }],
    include: { _count: { select: { questions: true } } },
  });
  const course = courses.find((c) => c.slug === sp.course) ?? courses.find((c) => c.slug === "regents-algebra-1") ?? courses[0];
  const coverage = await db.course.findMany({
    orderBy: { name: "asc" },
    include: { topics: { include: { _count: { select: { questions: { where: { active: true } } } } } } },
  });
  const topics = await db.topic.findMany({
    where: { courseId: course.id },
    orderBy: { order: "asc" },
    include: { _count: { select: { questions: true } } },
  });
  const topic = topics.find((t) => t.id === sp.topic);
  const page = Math.max(1, Number(sp.page ?? 1));
  // "missing=1": questions that mention a graph/table/diagram but have no image yet
  const missing = sp.missing === "1";
  const where = {
    courseId: course.id,
    ...(topic ? { topicId: topic.id } : {}),
    ...(missing
      ? {
          images: { none: {} },
          OR: ["graph", "table", "diagram", "shown", "figure", "below"].map((w) => ({ stem: { contains: w, mode: "insensitive" as const } })),
        }
      : {}),
  };
  const [total, questions] = await Promise.all([
    db.question.count({ where }),
    db.question.findMany({
      where,
      orderBy: [{ topic: { order: "asc" } }, { sourceAdministration: "asc" }, { sourceQuestionNumber: "asc" }],
      include: { topic: true, images: { select: imageMetaSelect } },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
  ]);
  const topicOptions = topics.map((t) => ({ id: t.id, name: t.name, order: t.order }));
  const link = (o: Record<string, string | undefined>) => {
    const q = new URLSearchParams(Object.entries({ course: course.slug, topic: topic?.id, missing: missing ? "1" : undefined, ...o }).filter(([, v]) => v) as [string, string][]);
    return `/admin/questions?${q}`;
  };

  return (
    <>
      <h1>Question bank</h1>
      <details className="card">
        <summary><strong>Coverage by course</strong> <span className="small muted">— questions loaded and topics still empty</span></summary>
        <table style={{ marginTop: 8 }}>
          <thead><tr><th>Course</th><th>Questions</th><th>Topics with no questions</th></tr></thead>
          <tbody>
            {coverage.map((c) => {
              const total = c.topics.reduce((n, t) => n + t._count.questions, 0);
              const empty = c.topics.filter((t) => t._count.questions === 0).length;
              return <tr key={c.id}><td>{c.name}</td><td>{total}</td><td>{empty} / {c.topics.length}</td></tr>;
            })}
          </tbody>
        </table>
      </details>

      <div className="row" style={{ marginBottom: 12 }}>
        {courses.map((c) => (
          <Link key={c.id} href={`/admin/questions?course=${c.slug}`} className={`btn small ${c.id === course.id ? "primary" : ""}`}>
            {c.name} <span className="muted">({c._count.questions})</span>
          </Link>
        ))}
      </div>

      <form className="row card" action="/admin/questions">
        <input type="hidden" name="course" value={course.slug} />
        <select name="topic" defaultValue={topic?.id ?? ""} aria-label="Topic">
          <option value="">All topics</option>
          {topics.map((t) => <option key={t.id} value={t.id}>{t.order + 1}. {t.name} ({t._count.questions})</option>)}
        </select>
        <label className="check" style={{ margin: 0 }}><input type="checkbox" name="missing" value="1" defaultChecked={missing} /> Only questions that mention a graph, table, or diagram but have no image</label>
        <button>Filter</button>
      </form>

      <details className="card">
        <summary><strong>Add a question</strong></summary>
        <AddQuestionForm topics={topicOptions} defaultTopicId={topic?.id} />
      </details>

      <p className="muted small">{total} question{total === 1 ? "" : "s"}{topic ? ` in “${topic.name}”` : ""}. Correct answers are highlighted in green.</p>

      {questions.map((q) => {
        const images = groupImages(q.images);
        const sorted = [...q.images].sort((a, b) => a.slot - b.slot || a.position - b.position);
        return (
          <div key={q.id} className="card" id={q.id}>
            <div className="row small muted" style={{ marginBottom: 8 }}>
              <span style={{ marginRight: "auto" }}>Topic {q.topic.order + 1}: {q.topic.name}</span>
              {!q.active && <span className="badge bad">Inactive</span>}
              <span className="badge">{q.images.length} image{q.images.length === 1 ? "" : "s"}</span>
            </div>
            <Preview q={{ id: q.id, stem: q.stem, choices: q.choices, images, citation: citationFor(q), answerIndex: q.answerIndex }} />

            <h3 style={{ fontSize: "1rem", marginTop: 16 }}>Images</h3>
            {sorted.length === 0 && <p className="small muted">No images yet.</p>}
            {sorted.map((im) => (
              <div key={im.id} className="row" style={{ marginBottom: 8 }}>
                <img src={`/api/question-images/${im.id}`} alt={im.alt} style={{ width: 90, height: 60, objectFit: "contain", background: "#fff", border: "1px solid var(--border)", borderRadius: 4 }} />
                <span className="badge">{slotName(im.slot)}</span>
                <form action={updateImageAlt} className="row" style={{ flex: 1 }}>
                  <input type="hidden" name="imageId" value={im.id} />
                  <input name="alt" defaultValue={im.alt} style={{ flex: 1, minWidth: 180 }} aria-label="Image description" />
                  <button className="small">Save description</button>
                </form>
                <form action={deleteQuestionImage}>
                  <input type="hidden" name="imageId" value={im.id} />
                  <button className="small">Remove</button>
                </form>
              </div>
            ))}
            <UploadImageForm questionId={q.id} />

            <details style={{ marginTop: 12 }}>
              <summary>Edit question</summary>
              <EditQuestionForm topics={topicOptions} q={{
                id: q.id, topicId: q.topicId, stem: q.stem, choices: q.choices, answerIndex: q.answerIndex, active: q.active,
                source: q.source, sourceExam: q.sourceExam, sourceAdministration: q.sourceAdministration,
                sourceQuestionNumber: q.sourceQuestionNumber, sourceUrl: q.sourceUrl, explanation: q.explanation,
              }} />
            </details>
          </div>
        );
      })}

      <div className="row">
        {page > 1 && <Link className="btn" href={link({ page: String(page - 1) })}>← Previous</Link>}
        {page * PAGE_SIZE < total && <Link className="btn" href={link({ page: String(page + 1) })}>Next →</Link>}
      </div>
    </>
  );
}
