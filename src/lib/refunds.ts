/**
 * Refund policy, as pure functions.
 *
 *  - Student cancels ≥ 24h before the start  → full refund
 *  - Student cancels < 24h before the start  → may cancel, no refund
 *  - Student misses the session (no-show)    → no refund
 *  - Tutor cancels, or tutor misses session  → full refund
 *  - Admin                                   → may refund at their discretion
 */
import { CANCELLATION_WINDOW_HOURS } from "./legal";

export type Actor = "STUDENT" | "TUTOR" | "ADMIN";

export interface RefundableBooking {
  status: string;
  startsAt: Date;
  amountCents: number;
  refundedAt: Date | null;
}

export type CancelDecision =
  | { allowed: false; reason: string }
  | { allowed: true; refundCents: number; reason: string };

export function hoursUntil(b: { startsAt: Date }, now: Date) {
  return (b.startsAt.getTime() - now.getTime()) / 3_600_000;
}

export function cancelDecision(b: RefundableBooking, actor: Actor, now = new Date()): CancelDecision {
  if (b.status !== "CONFIRMED") return { allowed: false, reason: "Only confirmed sessions can be cancelled." };
  if (b.startsAt <= now) return { allowed: false, reason: "This session has already started." };
  const full = b.refundedAt ? 0 : b.amountCents;

  switch (actor) {
    case "STUDENT":
      return hoursUntil(b, now) >= CANCELLATION_WINDOW_HOURS
        ? { allowed: true, refundCents: full, reason: `Cancelled by student at least ${CANCELLATION_WINDOW_HOURS} hours in advance` }
        : { allowed: true, refundCents: 0, reason: `Cancelled by student less than ${CANCELLATION_WINDOW_HOURS} hours in advance (not refundable)` };
    case "TUTOR":
      return { allowed: true, refundCents: full, reason: "Cancelled by tutor" };
    case "ADMIN":
      return { allowed: true, refundCents: full, reason: "Cancelled by administrator" };
  }
}

/** Refund owed when a session's outcome is settled. */
export function outcomeRefundCents(b: RefundableBooking, outcome: string): number {
  if (b.refundedAt) return 0;
  return outcome === "TUTOR_NO_SHOW" ? b.amountCents : 0; // student no-show: no refund
}
