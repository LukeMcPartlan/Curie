import { apiOnboardedUser } from "@/lib/consent";
import { db } from "@/lib/db";
import { citationFor } from "@/lib/assessment/service";
import { groupImages, imageMetaSelect } from "@/lib/question-images";
import { json } from "@/lib/api";

// GET /api/practice/next?topicId=...  — prefers questions the student hasn't practiced recently.
export async function GET(req: Request) {
  const auth = await apiOnboardedUser();
  if (!auth.user) return json({ error: auth.error }, auth.status);
  const user = auth.user;
  const topicId = new URL(req.url).searchParams.get("topicId") ?? "";
  const recent = await db.practiceAttempt.findMany({
    where: { userId: user.id, question: { topicId } },
    orderBy: { createdAt: "desc" },
    take: 20,
    select: { questionId: true },
  });
  const all = await db.question.findMany({ where: { topicId, active: true }, select: { id: true } });
  if (!all.length) return json({ question: null });
  const recentIds = new Set(recent.map((r) => r.questionId));
  const fresh = all.filter((q) => !recentIds.has(q.id));
  const pool = fresh.length ? fresh : all;
  const q = await db.question.findUniqueOrThrow({
    where: { id: pool[Math.floor(Math.random() * pool.length)].id },
    include: { images: { select: imageMetaSelect } },
  });
  return json({
    question: { id: q.id, stem: q.stem, choices: q.choices, images: groupImages(q.images), citation: citationFor(q) },
  });
}
