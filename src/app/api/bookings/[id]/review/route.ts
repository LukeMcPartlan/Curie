import { z } from "zod";
import { apiUser } from "@/lib/session";
import { db } from "@/lib/db";
import { recomputeTutorRating } from "@/lib/booking";
import { handleError, json, unauthorized } from "@/lib/api";

const Body = z.object({ rating: z.number().int().min(1).max(5), comment: z.string().max(2000).optional() });

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await apiUser();
  if (!user) return unauthorized();
  try {
    const { rating, comment } = Body.parse(await req.json());
    const b = await db.booking.findFirst({ where: { id: (await params).id, studentId: user.id } });
    if (!b) return json({ error: "Not found" }, 404);
    if (b.status !== "COMPLETED" && !(b.status === "CONFIRMED" && b.endsAt < new Date()))
      return json({ error: "You can review a session after it ends." }, 400);
    await db.sessionReview.upsert({
      where: { bookingId: b.id },
      create: { bookingId: b.id, studentId: user.id, tutorId: b.tutorId, rating, comment },
      update: { rating, comment },
    });
    await recomputeTutorRating(b.tutorId);
    return json({ ok: true });
  } catch (e) {
    return handleError(e);
  }
}
