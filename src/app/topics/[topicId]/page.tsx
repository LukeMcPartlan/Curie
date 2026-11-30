import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireOnboarded } from "@/lib/consent";
import { studentProgress } from "@/lib/progress";
import { MASTERY_LABEL } from "@/lib/mastery";
import { PracticeRunner } from "./PracticeRunner";

export const dynamic = "force-dynamic";

export default async function TopicPage({ params }: { params: Promise<{ topicId: string }> }) {
  const { topicId } = await params;
  const user = await requireOnboarded(`/topics/${topicId}`);
  const topic = await db.topic.findUnique({ where: { id: topicId }, include: { course: true } });
  if (!topic) notFound();
  const { courses } = await studentProgress(user.id);
  const t = courses.find((c) => c.id === topic.courseId)?.topics.find((x) => x.id === topicId);
  const total = await db.topic.count({ where: { courseId: topic.courseId } });

  return (
    <>
      <div className="small muted"><Link href="/dashboard">My work</Link> · {topic.course.name} · Topic {topic.order + 1} of {total}</div>
      <div className="row" style={{ alignItems: "center" }}>
        <h1 style={{ marginRight: "auto" }}>{topic.name}</h1>
        {t && <span className="row small"><span className={`sq ${t.mastery}`} aria-hidden /> {MASTERY_LABEL[t.mastery]}{t.answered > 0 && ` · ${t.correct}/${t.answered} correct`}</span>}
      </div>
      <p className="small muted">Get 4 of your last 5 right to master this topic. Stuck on a question? Request a tutor and they&apos;ll see the question before your session.</p>
      <PracticeRunner topicId={topicId} />
    </>
  );
}
