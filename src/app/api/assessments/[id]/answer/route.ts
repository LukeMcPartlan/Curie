import { z } from "zod";
import { apiOnboardedUser } from "@/lib/consent";
import { answer, getAssessmentView } from "@/lib/assessment/service";
import { handleError, json } from "@/lib/api";
import { capDuration } from "@/lib/time";

const Body = z.object({ questionId: z.string(), chosenIndex: z.number().int().min(0).max(3), durationMs: z.number().optional() });

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await apiOnboardedUser();
  if (!auth.user) return json({ error: auth.error }, auth.status);
  const user = auth.user;
  try {
    const { id } = await params;
    const body = Body.parse(await req.json());
    const { correct } = await answer(user.id, id, body.questionId, body.chosenIndex, capDuration(body.durationMs));
    return json({ correct, next: await getAssessmentView(user.id, id) });
  } catch (e) {
    return handleError(e);
  }
}
