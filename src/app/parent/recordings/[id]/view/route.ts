import { redirect } from "next/navigation";
import { currentUser } from "@/lib/session";
import { db } from "@/lib/db";
import { parentLinkFor } from "@/lib/parents";
import { recordingViewUrl } from "@/lib/recording";

/** A linked parent watches their own student's session recording. Logged as PARENT_VIEW. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user || user.role !== "PARENT") return new Response("Forbidden", { status: 403 });
  const rec = await db.recording.findUnique({ where: { id: (await params).id }, include: { booking: { select: { studentId: true } } } });
  if (!rec || !(await parentLinkFor(user.id, rec.booking.studentId))) return new Response("Not found", { status: 404 });
  redirect(await recordingViewUrl(rec.id, user.id, "PARENT_VIEW"));
}
