/**
 * Dev-only integration check for the refund rules against a local database:
 *   npx tsx scripts/check-refunds.ts
 * Creates a few throwaway bookings (payments marked "dev-skip") and prints the outcome.
 */
import { db } from "../src/lib/db";
import { cancelBooking, setOutcome } from "../src/lib/booking";

async function main() {
  const tutor = await db.tutorProfile.findFirstOrThrow({ where: { status: "APPROVED" } });
  const student = await db.user.findFirstOrThrow({ where: { role: "STUDENT", deletedAt: null } });
  const topic = await db.topic.findFirstOrThrow();
  const mk = (hours: number) =>
    db.booking.create({
      data: {
        studentId: student.id, tutorId: tutor.id, topicId: topic.id, status: "CONFIRMED", amountCents: 6000,
        startsAt: new Date(Date.now() + hours * 3.6e6), endsAt: new Date(Date.now() + (hours + 1) * 3.6e6),
        holdExpiresAt: new Date(), stripePaymentId: "dev-skip",
      },
    });

  const a = await mk(-3); await setOutcome(a.id, "TUTOR_NO_SHOW");
  const b = await mk(-3); await setOutcome(b.id, "STUDENT_NO_SHOW");
  const c = await mk(5); await cancelBooking(c.id, "STUDENT");
  const e = await mk(5); await cancelBooking(e.id, "TUTOR");
  const f = await mk(30); await cancelBooking(f.id, "STUDENT");

  for (const [label, id] of [
    ["tutor no-show", a.id], ["student no-show", b.id], ["student cancels 5h ahead", c.id],
    ["tutor cancels 5h ahead", e.id], ["student cancels 30h ahead", f.id],
  ] as const) {
    const r = await db.booking.findUniqueOrThrow({ where: { id } });
    console.log(label.padEnd(28), r.status.padEnd(16), r.refundAmountCents ? `refunded $${r.refundAmountCents / 100}` : "no refund");
  }
  await db.$disconnect();
}

main();
