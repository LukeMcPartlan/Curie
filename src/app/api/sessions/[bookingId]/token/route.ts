import { apiUser } from "@/lib/session";
import { db } from "@/lib/db";
import { livekitConfigured, LIVEKIT_URL, roomToken } from "@/lib/livekit";
import { json, unauthorized } from "@/lib/api";

const EARLY_JOIN_MIN = 10;
const LATE_LEAVE_MIN = 15;

export async function GET(_: Request, { params }: { params: Promise<{ bookingId: string }> }) {
  const user = await apiUser();
  if (!user) return unauthorized();
  if (!livekitConfigured) return json({ error: "Video is not configured on this server." }, 501);

  const b = await db.booking.findUnique({
    where: { id: (await params).bookingId },
    include: { tutor: true },
  });
  if (!b || b.status !== "CONFIRMED") return json({ error: "Session not found" }, 404);

  const isStudent = b.studentId === user.id;
  const isTutor = b.tutor.userId === user.id;
  if (!isStudent && !isTutor) return json({ error: "Not your session" }, 403);

  const now = Date.now();
  if (now < b.startsAt.getTime() - EARLY_JOIN_MIN * 60_000)
    return json({ error: `You can join ${EARLY_JOIN_MIN} minutes before the start time.` }, 403);
  if (now > b.endsAt.getTime() + LATE_LEAVE_MIN * 60_000) return json({ error: "This session has ended." }, 403);

  const token = isTutor
    ? await roomToken(b.id, `tutor:${b.tutorId}`, b.tutor.displayName)
    : await roomToken(b.id, `student:${b.id}`, "Student");
  return json({ token, serverUrl: LIVEKIT_URL });
}
