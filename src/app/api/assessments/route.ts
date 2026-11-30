import { z } from "zod";
import { apiOnboardedUser } from "@/lib/consent";
import { startOrResume } from "@/lib/assessment/service";
import { handleError, json } from "@/lib/api";

export async function POST(req: Request) {
  const auth = await apiOnboardedUser();
  if (!auth.user) return json({ error: auth.error }, auth.status);
  const user = auth.user;
  try {
    const { courseSlug } = z.object({ courseSlug: z.string() }).parse(await req.json());
    const a = await startOrResume(user.id, courseSlug);
    return json({ assessmentId: a.id });
  } catch (e) {
    return handleError(e);
  }
}
