import { apiOnboardedUser } from "@/lib/consent";
import { flagCurrentTopic, getAssessmentView } from "@/lib/assessment/service";
import { handleError, json } from "@/lib/api";

export async function POST(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await apiOnboardedUser();
  if (!auth.user) return json({ error: auth.error }, auth.status);
  const user = auth.user;
  try {
    const { id } = await params;
    await flagCurrentTopic(user.id, id);
    return json({ next: await getAssessmentView(user.id, id) });
  } catch (e) {
    return handleError(e);
  }
}
