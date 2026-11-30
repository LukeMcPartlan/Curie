import { BookingStatus, CancelActor, Prisma } from "@prisma/client";
import { db } from "./db";
import { computeRating } from "./rating";
import { cancelDecision, outcomeRefundCents } from "./refunds";
import { stripe } from "./stripe";
import { purgeExpiredRecordings } from "./recording";
import {
  BOOKING_HORIZON_DAYS,
  Interval,
  isFree,
  MIN_LEAD_HOURS,
  pickBestTutor,
  SESSION_MINUTES,
  slotsFromRules,
} from "./scheduling";

export const PRICE_CENTS = Number(process.env.SESSION_PRICE_CENTS ?? 6000);
// Stripe Checkout sessions must stay open at least 30 minutes, so we hold the slot that long.
export const HOLD_MINUTES = 31;

/** Bookings that occupy a tutor's time. Unpaid holds count only until they expire. */
function blockingWhere(now: Date): Prisma.BookingWhereInput {
  return {
    OR: [
      { status: { in: ["CONFIRMED", "COMPLETED", "STUDENT_NO_SHOW", "TUTOR_NO_SHOW"] } },
      { status: "PENDING_PAYMENT", holdExpiresAt: { gt: now } },
    ],
  };
}

type Client = Prisma.TransactionClient | typeof db;

async function qualifiedTutors(topicId: string, from: Date, to: Date, client: Client = db) {
  const now = new Date();
  return client.tutorProfile.findMany({
    where: { status: "APPROVED", topics: { some: { topicId } } },
    include: {
      availability: true,
      bookings: {
        where: { AND: [blockingWhere(now), { startsAt: { lt: to }, endsAt: { gt: from } }] },
        select: { startsAt: true, endsAt: true },
      },
      _count: { select: { bookings: { where: { status: "CONFIRMED", startsAt: { gt: now } } } } },
    },
  });
}

/** Open start times for a topic, without revealing which tutor would take them. */
export async function openSlots(topicId: string): Promise<Date[]> {
  const from = new Date(Date.now() + MIN_LEAD_HOURS * 3600_000);
  const to = new Date(Date.now() + BOOKING_HORIZON_DAYS * 86400_000);
  const tutors = await qualifiedTutors(topicId, from, to);
  const open = new Set<number>();
  for (const t of tutors) {
    const busy: Interval[] = t.bookings.map((b) => ({ start: b.startsAt, end: b.endsAt }));
    for (const s of slotsFromRules(t.availability, t.timezone, from, to)) {
      if (isFree(s, busy)) open.add(s.getTime());
    }
  }
  return [...open].sort((a, b) => a - b).map((t) => new Date(t));
}

/**
 * Reserve a slot: pick the highest-rated qualified tutor free at that time and
 * create a PENDING_PAYMENT hold. Runs SERIALIZABLE so two students can't grab
 * the same tutor-slot concurrently.
 */
export async function holdSlot(studentId: string, topicId: string, startsAt: Date) {
  if (startsAt.getTime() < Date.now() + MIN_LEAD_HOURS * 3600_000) {
    throw new BookingError("That time is too soon to book.");
  }
  const endsAt = new Date(startsAt.getTime() + SESSION_MINUTES * 60_000);

  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      return await db.$transaction(
        async (tx) => {
          const tutors = await qualifiedTutors(topicId, startsAt, endsAt, tx);
          const available = tutors.filter(
            (t) =>
              slotsFromRules(t.availability, t.timezone, startsAt, new Date(startsAt.getTime() + 1)).some(
                (s) => s.getTime() === startsAt.getTime(),
              ) && isFree(startsAt, t.bookings.map((b) => ({ start: b.startsAt, end: b.endsAt }))),
          );
          const best = pickBestTutor(
            available.map((t) => ({ ...t, upcomingSessionCount: t._count.bookings })),
          );
          if (!best) throw new BookingError("Sorry, that time was just taken. Please pick another.");
          return tx.booking.create({
            data: {
              studentId,
              tutorId: best.id,
              topicId,
              startsAt,
              endsAt,
              amountCents: PRICE_CENTS,
              holdExpiresAt: new Date(Date.now() + HOLD_MINUTES * 60_000),
            },
          });
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );
    } catch (e) {
      // P2034 = serialization failure; retry.
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2034") continue;
      throw e;
    }
  }
  throw new BookingError("The schedule is busy right now — please try again.");
}

export class BookingError extends Error {}

export async function confirmPayment(bookingId: string, stripePaymentId: string | null) {
  const b = await db.booking.findUniqueOrThrow({ where: { id: bookingId } });
  if (b.status === "CONFIRMED") return { ok: true as const };
  // Payment arrived after the hold lapsed: make sure the tutor is still free.
  const clash = await db.booking.findFirst({
    where: {
      id: { not: b.id },
      tutorId: b.tutorId,
      startsAt: { lt: b.endsAt },
      endsAt: { gt: b.startsAt },
      ...blockingWhere(new Date()),
    },
  });
  if (clash) {
    await db.booking.update({
      where: { id: b.id },
      data: { status: "CANCELLED", stripePaymentId, cancelledAt: new Date(), cancelledBy: "SYSTEM" },
    });
    await issueRefund(b.id, b.amountCents, "Time slot was no longer available when payment completed");
    return { ok: false as const };
  }
  await db.booking.update({ where: { id: b.id }, data: { status: "CONFIRMED", stripePaymentId } });
  return { ok: true as const };
}

/** Recompute and store a tutor's aggregate rating. Call after any input changes. */
export async function recomputeTutorRating(tutorId: string) {
  const [reviews, admin, held, missed] = await Promise.all([
    db.sessionReview.findMany({ where: { tutorId }, select: { rating: true } }),
    db.adminAssessment.findMany({ where: { tutorId }, orderBy: { createdAt: "desc" }, select: { score: true } }),
    db.booking.count({ where: { tutorId, status: { in: ["COMPLETED", "STUDENT_NO_SHOW"] } } }),
    db.booking.count({ where: { tutorId, status: "TUTOR_NO_SHOW" } }),
  ]);
  const r = computeRating({
    reviewScores: reviews.map((x) => x.rating),
    adminScores: admin.map((x) => x.score),
    heldSessions: held,
    missedSessions: missed,
  });
  await db.tutorProfile.update({ where: { id: tutorId }, data: { aggregateRating: r.aggregate } });
  return r;
}

/**
 * Refund a booking through Stripe. Idempotent: a booking is refunded at most
 * once (the refundedAt column is claimed atomically before calling Stripe).
 */
export async function issueRefund(bookingId: string, cents: number, reason: string) {
  if (cents <= 0) return null;
  const claim = await db.booking.updateMany({
    where: { id: bookingId, refundedAt: null },
    data: { refundedAt: new Date(), refundAmountCents: cents, refundReason: reason },
  });
  if (claim.count === 0) return null; // already refunded
  const b = await db.booking.findUniqueOrThrow({ where: { id: bookingId } });
  const isRealPayment = b.stripePaymentId && b.stripePaymentId !== "dev-skip";
  if (!isRealPayment) return "no-payment";
  if (!stripe) throw new Error("Stripe is not configured; cannot refund.");
  try {
    const refund = await stripe.refunds.create(
      { payment_intent: b.stripePaymentId!, amount: cents, metadata: { bookingId, reason } },
      { idempotencyKey: `refund-${bookingId}` },
    );
    await db.booking.update({ where: { id: bookingId }, data: { stripeRefundId: refund.id } });
    return refund.id;
  } catch (e) {
    // Release the claim so it can be retried.
    await db.booking.update({ where: { id: bookingId }, data: { refundedAt: null, refundAmountCents: null, refundReason: null } });
    throw e;
  }
}

/** Cancel a confirmed booking, applying the refund policy for whoever is cancelling. */
export async function cancelBooking(bookingId: string, actor: Exclude<CancelActor, "SYSTEM">) {
  const b = await db.booking.findUniqueOrThrow({ where: { id: bookingId } });
  const decision = cancelDecision(b, actor);
  if (!decision.allowed) throw new BookingError(decision.reason);
  const updated = await db.booking.updateMany({
    where: { id: bookingId, status: "CONFIRMED" },
    data: { status: "CANCELLED", cancelledAt: new Date(), cancelledBy: actor },
  });
  if (updated.count === 0) throw new BookingError("This booking was already changed.");
  await issueRefund(bookingId, decision.refundCents, decision.reason);
  return decision;
}

export async function setOutcome(bookingId: string, status: BookingStatus) {
  const b = await db.booking.update({ where: { id: bookingId }, data: { status } });
  // Tutor missed the session → automatic full refund. Student no-show → no refund.
  await issueRefund(bookingId, outcomeRefundCents(b, status), "Tutor missed the session");
  await recomputeTutorRating(b.tutorId);
  return b;
}

/**
 * Settle sessions that have ended, using LiveKit join records:
 *   tutor never joined → TUTOR_NO_SHOW (missed session)
 *   student never joined → STUDENT_NO_SHOW
 *   both joined → COMPLETED
 * Run from a cron (see /api/cron/finalize). Admins can override on /admin.
 */
export async function finalizeEndedSessions() {
  const ended = await db.booking.findMany({
    where: { status: "CONFIRMED", endsAt: { lt: new Date(Date.now() - 15 * 60_000) } },
  });
  for (const b of ended) {
    const status: BookingStatus = !b.tutorJoinedAt
      ? "TUTOR_NO_SHOW"
      : !b.studentJoinedAt
        ? "STUDENT_NO_SHOW"
        : "COMPLETED";
    await setOutcome(b.id, status);
  }
  await db.booking.updateMany({
    where: { status: "PENDING_PAYMENT", holdExpiresAt: { lt: new Date(Date.now() - 60 * 60_000) } },
    data: { status: "EXPIRED" },
  });
  const purged = await purgeExpiredRecordings();
  return { finalized: ended.length, recordingsPurged: purged };
}
