import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { LocalTime } from "@/components/LocalTime";
import { ReviewForm } from "./ReviewForm";

export const dynamic = "force-dynamic";

export default async function BookingPage({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<{ paid?: string }>;
}) {
  const { id } = await params;
  const { paid } = await searchParams;
  const user = await requireUser(`/bookings/${id}`);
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
      {b.status === "CANCELLED" && <p className="feedback bad">This booking was cancelled and refunded.</p>}
      <div className="card">
        <p><strong>When:</strong> <LocalTime iso={b.startsAt.toISOString()} /></p>
        <p><strong>Tutor:</strong> {b.tutor.displayName}</p>
        <p><strong>Status:</strong> {b.status.replace(/_/g, " ").toLowerCase()}</p>
        {b.status === "CONFIRMED" && !ended && (
          joinable
            ? <Link className="btn primary" href={`/session/${b.id}`}>Join session</Link>
            : <p className="small muted">The Join button appears here 10 minutes before your session.</p>
        )}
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
