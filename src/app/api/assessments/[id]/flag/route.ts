import { apiUser } from "@/lib/session";
import { flagCurrentTopic, getAssessmentView } from "@/lib/assessment/service";
import { handleError, json, unauthorized } from "@/lib/api";

export async function POST(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await apiUser();
  if (!user) return unauthorized();
  try {
    const { id } = await params;
    await flagCurrentTopic(user.id, id);
    return json({ next: await getAssessmentView(user.id, id) });
  } catch (e) {
    return handleError(e);
  }
}
