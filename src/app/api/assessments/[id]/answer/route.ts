import { z } from "zod";
import { apiUser } from "@/lib/session";
import { answer, getAssessmentView } from "@/lib/assessment/service";
import { handleError, json, unauthorized } from "@/lib/api";

const Body = z.object({ questionId: z.string(), chosenIndex: z.number().int().min(0).max(3) });

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await apiUser();
  if (!user) return unauthorized();
  try {
    const { id } = await params;
    const body = Body.parse(await req.json());
    const { correct } = await answer(user.id, id, body.questionId, body.chosenIndex);
    return json({ correct, next: await getAssessmentView(user.id, id) });
  } catch (e) {
    return handleError(e);
  }
}
