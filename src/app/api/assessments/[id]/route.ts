import { apiOnboardedUser } from "@/lib/consent";
import { getAssessmentView } from "@/lib/assessment/service";
import { json } from "@/lib/api";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await apiOnboardedUser();
  if (!auth.user) return json({ error: auth.error }, auth.status);
  const user = auth.user;
  const view = await getAssessmentView(user.id, (await params).id);
  return view ? json(view) : json({ error: "Not found" }, 404);
}
