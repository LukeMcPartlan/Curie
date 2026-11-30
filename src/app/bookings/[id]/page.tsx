import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireOnboarded } from "@/lib/consent";
import { LocalTime } from "@/components/LocalTime";
import { ReviewForm } from "./ReviewForm";
import { CancelButton } from "@/components/CancelButton";
import { cancelDecision } from "@/lib/refunds";
import { CANCELLATION_WINDOW_HOURS } from "@/lib/legal";

export const dynamic = "force-dynamic";

export default async function BookingPage({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<{ paid?: string }>;
}) {
  const { id } = await params;
  const { paid } = await searchParams;
  const user = await requireOnboarded(`/bookings/${id}`);
  const b = await db.booking.findFirst({
    where: { id, studentId: user.id },
    include: { topic: { include: { course: true } }, tutor: true, review: true },
  });
  if (!b) notFound();
  const now = Date.now();
  const joinable = b.status === "CONFIRMED" && now >= b.startsAt.getTime() - 10 * 60_000 && now <= b.endsAt.getTime() + 15 * 60_000;
  const ended = b.endsAt.getTime() < now;

  return (
    <>
      <h1>{b.topic.name}</h1>
      <p className="muted">{b.topic.course.name}</p>
      {b.status === "PENDING_PAYMENT" && (
        <p className="feedback bad">{paid ? "Confirming your payment… refresh in a moment." : "Awaiting payment."}</p>
      )}
      {b.status === "CANCELLED" && (
        <p className="feedback bad">
          This session was cancelled{b.cancelledBy === "TUTOR" ? " by the tutor" : ""}.{" "}
          {b.refundedAt ? `A refund of $${((b.refundAmountCents ?? 0) / 100).toFixed(2)} was issued to your original payment method (allow 5–10 business days).` : "No refund was issued under our refund policy."}
        </p>
      )}
      {b.status === "TUTOR_NO_SHOW" && (
        <p className="feedback bad">
          Your tutor missed this session — we&apos;re sorry. {b.refundedAt ? "A full refund has been issued." : "A full refund is being processed."}
        </p>
      )}
      <div className="card">
        <p><strong>When:</strong> <LocalTime iso={b.startsAt.toISOString()} /></p>
        <p><strong>Tutor:</strong> {b.tutor.displayName}</p>
        <p><strong>Status:</strong> {b.status.replace(/_/g, " ").toLowerCase()}</p>
        {b.status === "CONFIRMED" && !ended && (
          joinable
            ? <Link className="btn primary" href={`/session/${b.id}`}>Join session</Link>
            : <p className="small muted">The Join button appears here 10 minutes before your session.</p>
        )}
        {b.status === "CONFIRMED" && !ended && (() => {
          const d = cancelDecision(b, "STUDENT");
          if (!d.allowed) return null;
          const text = d.refundCents > 0
            ? `Cancel this session? You'll get a full refund of $${(d.refundCents / 100).toFixed(2)}.`
            : `Your session starts in less than ${CANCELLATION_WINDOW_HOURS} hours, so cancelling now is NOT refundable. Cancel anyway?`;
          return (
            <div style={{ marginTop: 12 }}>
              <CancelButton bookingId={b.id} confirmText={text} />
              <p className="small muted">
                {d.refundCents > 0
                  ? `Free cancellation until ${CANCELLATION_WINDOW_HOURS} hours before the session.`
                  : `Cancellations within ${CANCELLATION_WINDOW_HOURS} hours of the session are not refundable.`}
              </p>
            </div>
          );
        })()}
      </div>
      {ended && (b.status === "COMPLETED" || b.status === "CONFIRMED") && (
        <div className="card">
          <h2 style={{ marginTop: 0 }}>How was your session?</h2>
          <ReviewForm bookingId={b.id} initial={b.review ? { rating: b.review.rating, comment: b.review.comment ?? "" } : undefined} />
        </div>
      )}
    </>
  );
}
