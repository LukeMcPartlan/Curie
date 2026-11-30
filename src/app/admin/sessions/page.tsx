import Link from "next/link";
import { db } from "@/lib/db";
import { LocalTime } from "@/components/LocalTime";
import { minorInfoFor, money } from "@/lib/admin-data";
import { adminCancelBooking, adminRefund, setBookingOutcome } from "../actions";

export const dynamic = "force-dynamic";

export default async function AdminSessions() {
  const now = new Date();
  const [upcoming, recent] = await Promise.all([
    db.booking.findMany({
      where: { status: "CONFIRMED", endsAt: { gt: now } },
      include: { tutor: true, topic: { include: { course: true } } },
      orderBy: { startsAt: "asc" },
      take: 50,
    }),
    db.booking.findMany({
      where: { status: { in: ["CONFIRMED", "COMPLETED", "STUDENT_NO_SHOW", "TUTOR_NO_SHOW", "CANCELLED"] }, endsAt: { lt: now } },
      include: { tutor: true, topic: { include: { course: true } } },
      orderBy: { startsAt: "desc" },
      take: 50,
    }),
  ]);
  const minorInfo = await minorInfoFor([...new Set([...upcoming, ...recent].map((b) => b.studentId))]);

  return (
    <>
      <h1>Sessions</h1>

      <h2>Upcoming</h2>
      {upcoming.length === 0 ? <p className="muted">None.</p> : (
        <div style={{ overflowX: "auto" }}>
          <table><tbody>
            {upcoming.map((b) => (
              <tr key={b.id}>
                <td><LocalTime iso={b.startsAt.toISOString()} style="short" /></td>
                <td>{b.tutor.displayName}<div className="small muted">{b.topic.course.name}: {b.topic.name}</div></td>
                <td className="small"><Link href={`/admin/users/${b.studentId}`}>Student</Link> · {minorInfo.get(b.studentId) ?? "Adult"}</td>
                <td>
                  <form action={adminCancelBooking}><input type="hidden" name="bookingId" value={b.id} /><button className="small">Cancel + full refund</button></form>
                </td>
              </tr>
            ))}
          </tbody></table>
        </div>
      )}

      <h2>Recent — outcomes &amp; refunds</h2>
      <p className="small muted">
        Set automatically from video-room join records (tutor never joined = missed, and the student is refunded
        automatically). Override here if needed; changes update the tutor&apos;s rating. Marking TUTOR_NO_SHOW issues a
        full refund. Sessions still showing CONFIRMED after they ended mean the scheduled job isn&apos;t running (see
        Maintenance).
      </p>
      <div style={{ overflowX: "auto" }}>
        <table>
          <thead><tr><th>When</th><th>Tutor</th><th>Topic</th><th>Joined</th><th>Outcome</th><th>Refund</th></tr></thead>
          <tbody>
            {recent.map((b) => (
              <tr key={b.id}>
                <td><LocalTime iso={b.startsAt.toISOString()} style="short" /></td>
                <td>{b.tutor.displayName}</td>
                <td>{b.topic.name}<div className="small muted">{b.topic.course.name}</div>{minorInfo.has(b.studentId) && <div className="small muted">{minorInfo.get(b.studentId)}</div>}</td>
                <td className="small">Tutor: {b.tutorJoinedAt ? "yes" : "no"}<br />Student: {b.studentJoinedAt ? "yes" : "no"}</td>
                <td>
                  {b.status === "CANCELLED" ? <span className="small">Cancelled{b.cancelledBy ? ` by ${b.cancelledBy.toLowerCase()}` : ""}</span> : (
                    <form action={setBookingOutcome} className="row">
                      <input type="hidden" name="bookingId" value={b.id} />
                      <select name="status" defaultValue={b.status} aria-label="Outcome">
                        {["CONFIRMED", "COMPLETED", "STUDENT_NO_SHOW", "TUTOR_NO_SHOW"].map((s) => <option key={s}>{s}</option>)}
                      </select>
                      <button className="small">Save</button>
                    </form>
                  )}
                  <Link className="small" href={`/admin/recordings?booking=${b.id}`}>Recordings</Link>
                </td>
                <td className="small">
                  {b.refundedAt ? <>{money(b.refundAmountCents)} refunded<div className="muted">{b.refundReason}</div></> : (
                    <form action={adminRefund}>
                      <input type="hidden" name="bookingId" value={b.id} />
                      <input name="reason" placeholder="Reason" style={{ width: 110 }} />
                      <button className="small">Refund {money(b.amountCents)}</button>
                    </form>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
