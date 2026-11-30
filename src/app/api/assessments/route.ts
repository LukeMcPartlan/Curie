import { z } from "zod";
import { apiUser } from "@/lib/session";
import { startOrResume } from "@/lib/assessment/service";
import { handleError, json, unauthorized } from "@/lib/api";

export async function POST(req: Request) {
  const user = await apiUser();
  if (!user) return unauthorized();
  try {
    const { courseSlug } = z.object({ courseSlug: z.string() }).parse(await req.json());
    const a = await startOrResume(user.id, courseSlug);
    return json({ assessmentId: a.id });
  } catch (e) {
    return handleError(e);
  }
}
