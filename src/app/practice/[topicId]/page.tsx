import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireOnboarded } from "@/lib/consent";
import { PracticeRunner } from "./PracticeRunner";

export default async function PracticePage({ params }: { params: Promise<{ topicId: string }> }) {
  const { topicId } = await params;
  await requireOnboarded(`/practice/${topicId}`);
  const topic = await db.topic.findUnique({ where: { id: topicId }, include: { course: true } });
  if (!topic) notFound();
  return (
    <>
      <div className="small muted"><Link href={`/courses/${topic.course.slug}`}>{topic.course.name}</Link></div>
      <h1>Practice: {topic.name}</h1>
      <PracticeRunner topicId={topicId} />
      <p className="small"><Link href={`/book/${topicId}`}>Want help with this? Book a tutor →</Link></p>
    </>
  );
}
