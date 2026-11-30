/**
 * A student's progress, used by the student dashboard, the parent view, and the
 * admin user pages. Read-only.
 */
import { db } from "./db";
import type { EngineState, TopicStatus } from "./assessment/engine";
import { topicMastery, type Mastery } from "./mastery";

export interface TopicProgress {
  id: string;
  name: string;
  order: number;
  mastery: Mastery;
  answered: number;
  correct: number;
}

export interface CourseProgress {
  id: string;
  slug: string;
  name: string;
  topics: TopicProgress[];
  counts: Record<Mastery, number>;
  secondsOnQuestions: number;
}

export interface TimeSummary {
  secondsOnQuestions: number;
  secondsInLessons: number;
  questionsAnswered: number;
  lessonsAttended: number;
}

const RECENT_PER_TOPIC = 5;

export async function studentProgress(userId: string): Promise<{ courses: CourseProgress[]; time: TimeSummary }> {
  const [practice, assessmentAnswers, assessments, reviews, bookings] = await Promise.all([
    db.practiceAttempt.findMany({
      where: { userId },
      select: { correct: true, durationMs: true, createdAt: true, question: { select: { topicId: true, courseId: true } } },
      orderBy: { createdAt: "desc" },
      take: 5000,
    }),
    db.assessmentAnswer.findMany({
      where: { assessment: { userId } },
      select: { correct: true, durationMs: true, createdAt: true, question: { select: { topicId: true, courseId: true } } },
      orderBy: { createdAt: "desc" },
      take: 5000,
    }),
    db.assessment.findMany({ where: { userId }, orderBy: { createdAt: "desc" } }),
    db.studentReviewTopic.findMany({ where: { userId, resolved: false }, select: { topicId: true, topic: { select: { courseId: true } } } }),
    db.booking.findMany({
      where: { studentId: userId, status: { in: ["CONFIRMED", "COMPLETED", "TUTOR_NO_SHOW", "STUDENT_NO_SHOW"] } },
      select: { studentSecondsInRoom: true, studentJoinedAt: true, topic: { select: { courseId: true } } },
    }),
  ]);

  const answers = [...practice, ...assessmentAnswers].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  const courseIds = new Set<string>([
    ...answers.map((a) => a.question.courseId),
    ...assessments.map((a) => a.courseId),
    ...reviews.map((r) => r.topic.courseId),
    ...bookings.map((b) => b.topic.courseId),
  ]);

  const courses = await db.course.findMany({
    where: { id: { in: [...courseIds] } },
    include: { topics: { orderBy: { order: "asc" } } },
    orderBy: { name: "asc" },
  });
  const openReview = new Set(reviews.map((r) => r.topicId));

  const result: CourseProgress[] = courses.map((c) => {
    // Status from the most recent completed assessment in this course, if any
    const latest = assessments.find((a) => a.courseId === c.id && a.status === "COMPLETE")
      ?? assessments.find((a) => a.courseId === c.id);
    const statuses = (latest?.state as unknown as EngineState | undefined)?.statuses;
    const topics: TopicProgress[] = c.topics.map((t, i) => {
      const mine = answers.filter((a) => a.question.topicId === t.id);
      const st = statuses?.[i] as TopicStatus | undefined;
      return {
        id: t.id,
        name: t.name,
        order: t.order,
        mastery: topicMastery({
          assessmentStatus: st,
          openReview: openReview.has(t.id),
          recent: mine.slice(0, RECENT_PER_TOPIC).map((a) => a.correct),
        }),
        answered: mine.length,
        correct: mine.filter((a) => a.correct).length,
      };
    });
    const counts = { green: 0, yellow: 0, red: 0, blank: 0 } as Record<Mastery, number>;
    for (const t of topics) counts[t.mastery]++;
    const ms = answers.filter((a) => a.question.courseId === c.id).reduce((n, a) => n + (a.durationMs ?? 0), 0);
    return { id: c.id, slug: c.slug, name: c.name, topics, counts, secondsOnQuestions: Math.round(ms / 1000) };
  });

  return {
    courses: result,
    time: {
      secondsOnQuestions: Math.round(answers.reduce((n, a) => n + (a.durationMs ?? 0), 0) / 1000),
      secondsInLessons: bookings.reduce((n, b) => n + b.studentSecondsInRoom, 0),
      questionsAnswered: answers.length,
      lessonsAttended: bookings.filter((b) => b.studentJoinedAt).length,
    },
  };
}
