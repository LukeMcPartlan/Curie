import { z } from "zod";
import { apiUser } from "@/lib/session";
import { db } from "@/lib/db";
import { handleError, json, unauthorized } from "@/lib/api";

const Body = z.object({ questionId: z.string(), chosenIndex: z.number().int().min(0).max(3) });

export async function POST(req: Request) {
  const user = await apiUser();
  if (!user) return unauthorized();
  try {
    const { questionId, chosenIndex } = Body.parse(await req.json());
    const q = await db.question.findUniqueOrThrow({ where: { id: questionId } });
    const correct = q.answerIndex === chosenIndex;
    await db.practiceAttempt.create({ data: { userId: user.id, questionId, chosenIndex, correct } });
    return json({ correct, answerIndex: q.answerIndex, explanation: q.explanation });
  } catch (e) {
    return handleError(e);
  }
}
