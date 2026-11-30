/**
 * Dev-only check of the reminder job against a local database:
 *   npx tsx scripts/check-reminders.ts
 * Creates throwaway confirmed bookings at different distances from now, runs the
 * job twice, and prints which reminders were recorded (each should appear once).
 */
import { db } from "../src/lib/db";
import { sendDueReminders } from "../src/lib/reminder-job";

async function main() {
  const tutor = await db.tutorProfile.findFirstOrThrow({ where: { status: "APPROVED" } });
  await db.tutorProfile.update({ where: { id: tutor.id }, data: { phone: "+15185550100", smsOptIn: true, emailReminders: true } });
  const student = await db.user.findFirstOrThrow({ where: { role: "STUDENT", deletedAt: null } });
  const topic = await db.topic.findFirstOrThrow();
  const mk = (mins: number) =>
    db.booking.create({
      data: {
        studentId: student.id, tutorId: tutor.id, topicId: topic.id, status: "CONFIRMED", amountCents: 6000,
        startsAt: new Date(Date.now() + mins * 60_000), endsAt: new Date(Date.now() + (mins + 60) * 60_000),
        holdExpiresAt: new Date(), stripePaymentId: "dev-skip",
      },
    });
  const made = { "23h away": await mk(23 * 60), "50 min away": await mk(50), "10 min away": await mk(10), "3 days away": await mk(3 * 24 * 60) };

  const first = await sendDueReminders();
  const second = await sendDueReminders();
  console.log("run 1:", first, " run 2:", second);
  for (const [label, b] of Object.entries(made)) {
    const logs = await db.notificationLog.findMany({ where: { bookingId: b.id }, orderBy: { channel: "asc" } });
    console.log(label.padEnd(12), logs.map((l) => `${l.kind}/${l.channel}:${l.status}`).join(", ") || "(none)");
    await db.booking.update({ where: { id: b.id }, data: { status: "CANCELLED" } });
  }
  await db.$disconnect();
}

main();
