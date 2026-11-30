import { z } from "zod";
import { apiOnboardedUser } from "@/lib/consent";
import { db } from "@/lib/db";
import { capDuration } from "@/lib/time";
import { showsMastery } from "@/lib/mastery";
import { handleError, json } from "@/lib/api";

const Body = z.object({
  questionId: z.string(),
  chosenIndex: z.number().int().min(0).max(3),
  durationMs: z.number().optional(),
});

export async function POST(req: Request) {
  const auth = await apiOnboardedUser();
  if (!auth.user) return json({ error: auth.error }, auth.status);
  const user = auth.user;
  try {
    const { questionId, chosenIndex, durationMs } = Body.parse(await req.json());
    const q = await db.question.findUniqueOrThrow({ where: { id: questionId } });
    const correct = q.answerIndex === chosenIndex;
    await db.practiceAttempt.create({
      data: { userId: user.id, questionId, chosenIndex, correct, durationMs: capDuration(durationMs) },
    });

    // Mastering a topic in practice clears its "needs review" flag.
    let mastered = false;
    const review = await db.studentReviewTopic.findUnique({ where: { userId_topicId: { userId: user.id, topicId: q.topicId } } });
    if (review && !review.resolved) {
      const recent = await db.practiceAttempt.findMany({
        where: { userId: user.id, question: { topicId: q.topicId } },
        orderBy: { createdAt: "desc" },
        take: 5,
        select: { correct: true },
      });
      if (showsMastery(recent.map((r) => r.correct))) {
        await db.studentReviewTopic.update({ where: { id: review.id }, data: { resolved: true } });
        mastered = true;
      }
    }
    return json({ correct, answerIndex: q.answerIndex, explanation: q.explanation, mastered });
  } catch (e) {
    return handleError(e);
  }
}
