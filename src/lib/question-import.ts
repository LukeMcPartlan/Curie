import { PrismaClient, QuestionSource } from "@prisma/client";
import { z } from "zod";

/** File format for question bank imports — see data/questions/README.md */
const QuestionInput = z
  .object({
    topic: z.string(), // topic slug within the course
    stem: z.string().min(1),
    choices: z.array(z.string().min(1)).length(4),
    answer: z.number().int().min(1).max(4), // 1-based, like Regents answer keys
    explanation: z.string().optional(),
    image: z.string().optional(),
    source: z.nativeEnum(QuestionSource),
    exam: z.string(),
    administration: z.string(),
    number: z.number().int().positive(),
    url: z.string().url().optional(),
  })
  .refine((q) => q.source !== "REGENTS" || /Regents/i.test(q.exam), {
    message: "REGENTS items must cite the Regents exam name",
  });

export const QuestionFile = z.object({
  course: z.string(),
  questions: z.array(QuestionInput),
});

export async function importQuestionFile(db: PrismaClient, raw: unknown) {
  const file = QuestionFile.parse(raw);
  const course = await db.course.findUniqueOrThrow({
    where: { slug: file.course },
    include: { topics: true },
  });
  const topicBySlug = new Map(course.topics.map((t) => [t.slug, t.id]));
  let count = 0;
  for (const q of file.questions) {
    const topicId = topicBySlug.get(q.topic);
    if (!topicId) throw new Error(`Unknown topic "${q.topic}" for course ${course.slug} (question #${q.number})`);
    const data = {
      courseId: course.id,
      topicId,
      stem: q.stem,
      choices: q.choices,
      answerIndex: q.answer - 1,
      explanation: q.explanation ?? null,
      imageUrl: q.image ?? null,
      source: q.source,
      sourceExam: q.exam,
      sourceAdministration: q.administration,
      sourceQuestionNumber: q.number,
      sourceUrl: q.url ?? null,
    };
    await db.question.upsert({
      where: {
        courseId_sourceExam_sourceAdministration_sourceQuestionNumber: {
          courseId: course.id,
          sourceExam: q.exam,
          sourceAdministration: q.administration,
          sourceQuestionNumber: q.number,
        },
      },
      create: data,
      update: data,
    });
    count++;
  }
  return { course: course.slug, count };
}
