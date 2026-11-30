import { webhookReceiver } from "@/lib/livekit";
import { db } from "@/lib/db";
import { handleEgressUpdate, startRecording } from "@/lib/recording";
import { json } from "@/lib/api";

// LiveKit room + egress events: join tracking (missed-session detection) and recordings.
export async function POST(req: Request) {
  if (!webhookReceiver) return json({ error: "not configured" }, 501);
  let event;
  try {
    event = await webhookReceiver.receive(await req.text(), req.headers.get("authorization") ?? undefined);
  } catch {
    return json({ error: "bad signature" }, 400);
  }

  if (event.event === "participant_joined" && event.room?.name && event.participant?.identity) {
    const bookingId = event.room.name;
    const field = event.participant.identity.startsWith("tutor:") ? "tutorJoinedAt" : "studentJoinedAt";
    await db.booking.updateMany({ where: { id: bookingId, [field]: null }, data: { [field]: new Date() } });
    await startRecording(bookingId);
  }

  if (event.event.startsWith("egress_") && event.egressInfo) {
    await handleEgressUpdate(event.egressInfo);
  }
  return json({ ok: true });
}
