import { apiUser } from "@/lib/session";
import { getAssessmentView } from "@/lib/assessment/service";
import { json, unauthorized } from "@/lib/api";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await apiUser();
  if (!user) return unauthorized();
  const view = await getAssessmentView(user.id, (await params).id);
  return view ? json(view) : json({ error: "Not found" }, 404);
}
