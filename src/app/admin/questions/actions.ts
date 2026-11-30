"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { QuestionSource } from "@prisma/client";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/session";
import { validateImage } from "@/lib/question-images";

export interface ActionResult {
  error?: string;
  ok?: string;
}

const QuestionForm = z.object({
  topicId: z.string().min(1),
  stem: z.string().trim().min(1, "The question text can't be empty."),
  choice1: z.string(),
  choice2: z.string(),
  choice3: z.string(),
  choice4: z.string(),
  answer: z.coerce.number().int().min(1).max(4),
  source: z.nativeEnum(QuestionSource),
  sourceExam: z.string().trim().min(1, "Enter the exam name."),
  sourceAdministration: z.string().trim().min(1, "Enter the administration (e.g. June 2025)."),
  sourceQuestionNumber: z.coerce.number().int().positive("Enter the question number."),
  sourceUrl: z.string().trim().url().optional().or(z.literal("")),
  explanation: z.string().trim().optional(),
});

function parse(fd: FormData) {
  const raw = Object.fromEntries([...fd.entries()].filter(([, v]) => typeof v === "string"));
  const f = QuestionForm.parse(raw);
  return {
    topicId: f.topicId,
    stem: f.stem,
    choices: [f.choice1, f.choice2, f.choice3, f.choice4],
    answerIndex: f.answer - 1,
    source: f.source,
    sourceExam: f.sourceExam,
    sourceAdministration: f.sourceAdministration,
    sourceQuestionNumber: f.sourceQuestionNumber,
    sourceUrl: f.sourceUrl || null,
    explanation: f.explanation || null,
  };
}

function errorText(e: unknown) {
  if (e instanceof z.ZodError) return e.issues[0]?.message ?? "Please check the form.";
  if (e && typeof e === "object" && "code" in e && e.code === "P2002")
    return "A question with that exam, administration, and number already exists in this course.";
  return e instanceof Error ? e.message : "Something went wrong.";
}

export async function createQuestion(_: ActionResult, fd: FormData): Promise<ActionResult> {
  await requireRole("ADMIN");
  try {
    const data = parse(fd);
    const topic = await db.topic.findUniqueOrThrow({ where: { id: data.topicId } });
    await db.question.create({ data: { ...data, courseId: topic.courseId } });
  } catch (e) {
    return { error: errorText(e) };
  }
  revalidatePath("/admin/questions");
  return { ok: "Question added. Add images to it below." };
}

export async function updateQuestion(_: ActionResult, fd: FormData): Promise<ActionResult> {
  await requireRole("ADMIN");
  try {
    const data = parse(fd);
    const id = String(fd.get("id"));
    const imgs = await db.questionImage.findMany({ where: { questionId: id }, select: { slot: true } });
    const blank = data.choices.findIndex((c, i) => !c.trim() && !imgs.some((im) => im.slot === i + 1));
    if (blank >= 0) return { error: `Choice (${blank + 1}) needs text or an image.` };
    await db.question.update({ where: { id }, data: { ...data, active: fd.get("active") === "on" } });
  } catch (e) {
    return { error: errorText(e) };
  }
  revalidatePath("/admin/questions");
  return { ok: "Saved." };
}

export async function uploadQuestionImage(_: ActionResult, fd: FormData): Promise<ActionResult> {
  await requireRole("ADMIN");
  const questionId = String(fd.get("questionId"));
  const slot = Number(fd.get("slot"));
  const alt = String(fd.get("alt") ?? "").trim();
  const file = fd.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: "Choose an image file." };
  if (![0, 1, 2, 3, 4].includes(slot)) return { error: "Choose where the image goes." };
  if (alt.length < 3) return { error: "Describe the image (for students using screen readers)." };

  const bytes = new Uint8Array(await file.arrayBuffer());
  const v = validateImage(bytes);
  if ("error" in v) return { error: v.error };

  const last = await db.questionImage.findFirst({ where: { questionId, slot }, orderBy: { position: "desc" } });
  await db.questionImage.create({
    data: {
      questionId, slot, alt, position: (last?.position ?? -1) + 1,
      mimeType: v.mimeType, width: v.width, height: v.height, data: bytes,
    },
  });
  revalidatePath("/admin/questions");
  return { ok: "Image added." };
}

export async function deleteQuestionImage(fd: FormData) {
  await requireRole("ADMIN");
  await db.questionImage.delete({ where: { id: String(fd.get("imageId")) } });
  revalidatePath("/admin/questions");
}

export async function updateImageAlt(fd: FormData) {
  await requireRole("ADMIN");
  const alt = String(fd.get("alt") ?? "").trim();
  if (alt.length >= 3) await db.questionImage.update({ where: { id: String(fd.get("imageId")) }, data: { alt } });
  revalidatePath("/admin/questions");
}
