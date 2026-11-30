import { readFileSync } from "node:fs";
import path from "node:path";
import { PrismaClient, QuestionSource } from "@prisma/client";
import { z } from "zod";
import { validateImage } from "./question-images";

/** Image files referenced by question files live under this folder. */
export const IMAGE_ROOT = path.join(process.cwd(), "data", "question-images");

const ImageInput = z.object({
  file: z.string().regex(/^[\w\-/.]+$/, "Image paths may only contain letters, numbers, - _ . /"),
  alt: z.string().min(3, "Every image needs alt text describing it"),
  // "stem" = with the question text; 1–4 = on that answer choice
  slot: z.union([z.literal("stem"), z.number().int().min(1).max(4)]),
});

/** File format for question bank imports — see data/questions/README.md */
const QuestionInput = z
  .object({
    topic: z.string(), // topic slug within the course
    stem: z.string().min(1),
    choices: z.array(z.string()).length(4), // a choice may be blank if it is a picture
    answer: z.number().int().min(1).max(4), // 1-based, like Regents answer keys
    explanation: z.string().optional(),
    images: z.array(ImageInput).optional(),
    source: z.nativeEnum(QuestionSource),
    exam: z.string(),
    administration: z.string(),
    number: z.number().int().positive(),
    url: z.string().url().optional(),
  })
  .refine((q) => q.source !== "REGENTS" || /Regents/i.test(q.exam), {
    message: "REGENTS items must cite the Regents exam name",
  })
  .refine(
    (q) => q.choices.every((c, i) => c.trim() || q.images?.some((im) => im.slot === i + 1)),
    { message: "Each answer choice needs text or an image" },
  );

function loadImage(file: string) {
  const full = path.resolve(IMAGE_ROOT, file);
  if (!full.startsWith(IMAGE_ROOT + path.sep)) throw new Error(`Image path escapes ${IMAGE_ROOT}: ${file}`);
  const bytes = new Uint8Array(readFileSync(full));
  const v = validateImage(bytes);
  if ("error" in v) throw new Error(`${file}: ${v.error}`);
  return { bytes, ...v };
}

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
      source: q.source,
      sourceExam: q.exam,
      sourceAdministration: q.administration,
      sourceQuestionNumber: q.number,
      sourceUrl: q.url ?? null,
    };
    // Load and check images before writing anything for this question.
    const images = q.images?.map((im) => ({ ...im, ...loadImage(im.file) }));
    const saved = await db.question.upsert({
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
    // If the file lists images, it is the source of truth for them; if it lists none,
    // images added in the admin editor are left alone.
    if (images) {
      await db.$transaction([
        db.questionImage.deleteMany({ where: { questionId: saved.id } }),
        db.questionImage.createMany({
          data: images.map((im, position) => ({
            questionId: saved.id,
            slot: im.slot === "stem" ? 0 : im.slot,
            position,
            alt: im.alt,
            mimeType: im.mimeType,
            data: im.bytes,
            width: im.width,
            height: im.height,
          })),
        }),
      ]);
    }
    count++;
  }
  return { course: course.slug, count };
}
