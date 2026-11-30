import { Prisma } from "@prisma/client";
import { db } from "../db";
import { groupImages, imageMetaSelect, type SlottedImages } from "../question-images";
import {
  applyEvent,
  EngineEvent,
  EngineState,
  isFinished,
  reviewTopicIndexes,
  startAssessment,
  TopicStatus,
} from "./engine";

/** What the student sees — never includes the answer. */
export interface PublicQuestion {
  id: string;
  stem: string;
  choices: string[];
  images: SlottedImages;
  citation: string;
  topicName: string;
  topicNumber: number; // 1-based position in the course
  topicCount: number;
}

export function citationFor(q: {
  source: string;
  sourceExam: string | null;
  sourceAdministration: string | null;
  sourceQuestionNumber: number | null;
}) {
  if (q.source === "ORIGINAL") return q.sourceExam ?? "Original practice item";
  return `${q.sourceExam}, ${q.sourceAdministration}, Question ${q.sourceQuestionNumber}`;
}

async function orderedTopics(courseId: string) {
  return db.topic.findMany({ where: { courseId }, orderBy: { order: "asc" } });
}

/**
 * Advance until the engine points at a topic that has an unserved question
 * (or finishes). Topics with no questions are skipped via NO_QUESTIONS.
 */
async function pickQuestion(courseId: string, state: EngineState) {
  const topics = await orderedTopics(courseId);
  let s = state;
  while (!isFinished(s)) {
    const topic = topics[s.current!];
    const candidates = await db.question.findMany({
      where: { topicId: topic.id, active: true, id: { notIn: s.servedQuestionIds } },
      select: { id: true },
    });
    if (candidates.length) {
      const pick = candidates[Math.floor(Math.random() * candidates.length)];
      return { state: s, questionId: pick.id };
    }
    s = applyEvent(s, { type: "NO_QUESTIONS" });
  }
  return { state: s, questionId: null };
}

async function toPublic(questionId: string, topicCount: number): Promise<PublicQuestion> {
  const q = await db.question.findUniqueOrThrow({
    where: { id: questionId },
    include: { topic: true, images: { select: imageMetaSelect } },
  });
  return {
    id: q.id,
    stem: q.stem,
    choices: q.choices,
    images: groupImages(q.images),
    citation: citationFor(q),
    topicName: q.topic.name,
    topicNumber: q.topic.order + 1,
    topicCount,
  };
}

export async function startOrResume(userId: string, courseSlug: string) {
  const course = await db.course.findUniqueOrThrow({ where: { slug: courseSlug } });
  const existing = await db.assessment.findFirst({
    where: { userId, courseId: course.id, status: "IN_PROGRESS" },
  });
  if (existing) return existing;

  const topicCount = await db.topic.count({ where: { courseId: course.id } });
  const picked = await pickQuestion(course.id, startAssessment(topicCount));
  return db.assessment.create({
    data: {
      userId,
      courseId: course.id,
      state: picked.state as unknown as Prisma.InputJsonValue,
      currentQuestionId: picked.questionId,
      status: picked.questionId ? "IN_PROGRESS" : "COMPLETE",
    },
  });
}

export async function getAssessmentView(userId: string, assessmentId: string) {
  const a = await db.assessment.findFirst({ where: { id: assessmentId, userId }, include: { course: true } });
  if (!a) return null;
  const state = a.state as unknown as EngineState;
  return {
    id: a.id,
    courseName: a.course.name,
    courseSlug: a.course.slug,
    done: a.status === "COMPLETE",
    question: a.currentQuestionId ? await toPublic(a.currentQuestionId, state.topicCount) : null,
  };
}

async function finalize(userId: string, assessmentId: string, courseId: string, state: EngineState) {
  const topics = await orderedTopics(courseId);
  for (const i of reviewTopicIndexes(state)) {
    const reason = state.statuses[i] === "FLAGGED" ? "FLAGGED_BY_STUDENT" : "MISSED_IN_ASSESSMENT";
    await db.studentReviewTopic.upsert({
      where: { userId_topicId: { userId, topicId: topics[i].id } },
      create: { userId, topicId: topics[i].id, reason },
      update: { reason, resolved: false },
    });
  }
  await db.assessment.update({
    where: { id: assessmentId },
    data: { status: "COMPLETE", completedAt: new Date(), currentQuestionId: null },
  });
}

async function step(userId: string, assessmentId: string, event: EngineEvent) {
  const a = await db.assessment.findFirst({ where: { id: assessmentId, userId, status: "IN_PROGRESS" } });
  if (!a) throw new Error("Assessment not found or already complete");
  const next = await pickQuestion(a.courseId, applyEvent(a.state as unknown as EngineState, event));
  await db.assessment.update({
    where: { id: a.id },
    data: { state: next.state as unknown as Prisma.InputJsonValue, currentQuestionId: next.questionId },
  });
  if (!next.questionId) await finalize(userId, a.id, a.courseId, next.state);
  return a;
}

export async function answer(userId: string, assessmentId: string, questionId: string, chosenIndex: number, durationMs?: number | null) {
  const a = await db.assessment.findFirst({ where: { id: assessmentId, userId, status: "IN_PROGRESS" } });
  if (!a || a.currentQuestionId !== questionId) throw new Error("That question is not the current one");
  const q = await db.question.findUniqueOrThrow({ where: { id: questionId } });
  const correct = chosenIndex === q.answerIndex;
  await db.assessmentAnswer.create({ data: { assessmentId, questionId, chosenIndex, correct, durationMs: durationMs ?? null } });
  await step(userId, assessmentId, { type: "ANSWER", questionId, correct });
  return { correct };
}

export async function flagCurrentTopic(userId: string, assessmentId: string) {
  await step(userId, assessmentId, { type: "FLAG" });
}

export const STATUS_LABEL: Record<TopicStatus, string> = {
  UNSEEN: "Not assessed",
  PASSED: "Looks good",
  CONFIRMED: "Solid",
  NEEDS_REVIEW: "Needs review",
  FLAGGED: "You flagged this",
  SKIPPED: "No questions yet",
};
