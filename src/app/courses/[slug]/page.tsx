import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireOnboarded } from "@/lib/consent";
import { STATUS_LABEL } from "@/lib/assessment/service";
import type { EngineState } from "@/lib/assessment/engine";
import { StartAssessmentButton } from "@/components/StartAssessmentButton";

export const dynamic = "force-dynamic";

const badgeClass: Record<string, string> = {
  PASSED: "good", CONFIRMED: "good", NEEDS_REVIEW: "bad", FLAGGED: "warn", SKIPPED: "", UNSEEN: "",
};

export default async function CoursePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const user = await requireOnboarded(`/courses/${slug}`);
  const course = await db.course.findUnique({
    where: { slug },
    include: {
      topics: { orderBy: { order: "asc" }, include: { _count: { select: { questions: { where: { active: true } } } } } },
    },
  });
  if (!course) notFound();

  const [inProgress, latest, flags] = await Promise.all([
    db.assessment.findFirst({ where: { userId: user.id, courseId: course.id, status: "IN_PROGRESS" } }),
    db.assessment.findFirst({
      where: { userId: user.id, courseId: course.id, status: "COMPLETE" },
      orderBy: { completedAt: "desc" },
    }),
    db.studentReviewTopic.findMany({ where: { userId: user.id, topic: { courseId: course.id }, resolved: false } }),
  ]);
  const statuses = (latest?.state as unknown as EngineState | undefined)?.statuses;
  const flagged = new Set(flags.map((f) => f.topicId));
  const hasQuestions = course.topics.some((t) => t._count.questions > 0);

  return (
    <>
      <h1>{course.name}</h1>
      {course.note && <p className="muted">{course.note}</p>}
      <div className="card">
        {inProgress ? (
          <StartAssessmentButton courseSlug={slug} label="Resume your assessment" />
        ) : hasQuestions ? (
          <StartAssessmentButton courseSlug={slug} label={latest ? "Retake the assessment" : "Start the assessment"} />
        ) : (
          <p className="muted">The question bank for this course is still being built. Check back soon.</p>
        )}
        <p className="small muted">
          One question at a time, in course order. Get it right and you move ahead; miss two on a
          topic and we&apos;ll mark it for review and check the topic before it. You can flag any topic
          you want help with.
        </p>
      </div>

      <h2>Topics</h2>
      <table>
        <thead><tr><th>#</th><th>Topic</th><th>Status</th><th></th></tr></thead>
        <tbody>
          {course.topics.map((t, i) => {
            const st = statuses?.[i];
            const needs = flagged.has(t.id);
            return (
              <tr key={t.id}>
                <td>{i + 1}</td>
                <td>{t.name}</td>
                <td>
                  {needs ? <span className="badge bad">Review</span>
                    : st ? <span className={`badge ${badgeClass[st]}`}>{STATUS_LABEL[st]}</span>
                    : <span className="muted small">—</span>}
                </td>
                <td className="row">
                  {t._count.questions > 0 && <Link href={`/practice/${t.id}`}>Practice</Link>}
                  <Link href={`/book/${t.id}`}>Book a tutor</Link>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </>
  );
}
