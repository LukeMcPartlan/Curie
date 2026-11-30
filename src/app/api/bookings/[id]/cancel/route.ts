import { currentUser } from "@/lib/session";
import { db } from "@/lib/db";
import { cancelBooking } from "@/lib/booking";
import { handleError, json, unauthorized } from "@/lib/api";

/** Student or tutor cancels a confirmed session. The refund policy is applied in cancelBooking. */
export async function POST(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user) return unauthorized();
  try {
    const b = await db.booking.findUnique({ where: { id: (await params).id }, include: { tutor: true } });
    if (!b) return json({ error: "Not found" }, 404);
    const actor = b.studentId === user.id ? "STUDENT" : b.tutor.userId === user.id ? "TUTOR" : null;
    if (!actor) return json({ error: "Not your session" }, 403);
    const d = await cancelBooking(b.id, actor);
    return json({ ok: true, refundCents: d.allowed ? d.refundCents : 0 });
  } catch (e) {
    return handleError(e);
  }
}
