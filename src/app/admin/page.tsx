import { db } from "@/lib/db";
import { requireRole } from "@/lib/session";
import { LocalTime } from "@/components/LocalTime";
import Link from "next/link";
import { CronHealth } from "@/components/CronHealth";
import { TestEmailForm } from "@/components/TestEmailForm";
import { emailConfigured } from "@/lib/notify";
import {
  addAdminAssessment, adminCancelBooking, adminRefund, rejectParentConsent, setBookingOutcome, setTutorStatus,
  verifyParentConsent,
} from "./actions";

const money = (c: number | null) => `$${((c ?? 0) / 100).toFixed(2)}`;

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const admin = await requireRole("ADMIN");
  const [pendingParents, upcoming, tutors, needsOutcome, coverage] = await Promise.all([
    // Latest consent per under-13 student still awaiting verification
    db.consentRecord.findMany({
      where: { ageBracket: "UNDER_13", parentVerifiedAt: null, isTutorAgreement: false, user: { deletedAt: null } },
      include: { user: { select: { id: true, email: true } } },
      orderBy: { createdAt: "asc" },
    }),
    db.booking.findMany({
      where: { status: "CONFIRMED", endsAt: { gt: new Date() } },
      include: { tutor: true, topic: { include: { course: true } } },
      orderBy: { startsAt: "asc" },
      take: 50,
    }),
    db.tutorProfile.findMany({
      include: {
        user: { select: { email: true } },
        _count: { select: { topics: true, reviews: true, adminAssessments: true } },
        bookings: { select: { status: true } },
      },
      orderBy: [{ status: "asc" }, { aggregateRating: "desc" }],
    }),
    db.booking.findMany({
      where: { status: { in: ["CONFIRMED", "COMPLETED", "STUDENT_NO_SHOW", "TUTOR_NO_SHOW", "CANCELLED"] }, endsAt: { lt: new Date() } },
      include: { tutor: true, topic: { include: { course: true } } },
      orderBy: { startsAt: "desc" },
      take: 30,
    }),
    db.course.findMany({
      orderBy: { name: "asc" },
      include: { topics: { include: { _count: { select: { questions: { where: { active: true } } } } } } },
    }),
  ]);

  // Parent contact for minors (admin-only; never shown to tutors)
  const studentIds = [...new Set([...upcoming, ...needsOutcome].map((b) => b.studentId))];
  const consents = await db.consentRecord.findMany({
    where: { userId: { in: studentIds }, isTutorAgreement: false },
    orderBy: { createdAt: "desc" },
  });
  const minorInfo = new Map<string, string>();
  for (const c of consents) {
    if (!minorInfo.has(c.userId) && c.ageBracket !== "ADULT")
      minorInfo.set(c.userId, `Minor (${c.ageBracket === "TEEN" ? "13–17" : "under 13"}) · parent: ${c.parentName}, ${c.parentPhone}`);
  }

  return (
    <>
      <h1>Admin</h1>
      <p className="row"><Link href="/admin/users">All users →</Link><Link href="/admin/questions">Question bank →</Link><Link href="/admin/recordings">Session recordings →</Link></p>

      <CronHealth />
      <TestEmailForm defaultTo={admin.email} configured={emailConfigured} from={process.env.EMAIL_FROM ?? ""} />

      <h2>Parent consent to verify (under 13)</h2>
      {pendingParents.length === 0 ? <p className="muted">None waiting.</p> : (
        <>
          <p className="small muted">
            Call the parent or guardian. Confirm they are the child&apos;s parent or guardian, explain that sessions are
            recorded and what data we keep, and get their verbal consent. Then mark verified. If you can&apos;t verify
            within a reasonable time, choose &quot;Not verified&quot; to delete the child&apos;s data (required by COPPA).
          </p>
          <table><tbody>
            {[...new Map(pendingParents.map((c) => [c.userId, c])).values()].map((c) => (
              <tr key={c.id}>
                <td>{c.parentName}<div className="small muted">{c.parentPhone}</div></td>
                <td className="small muted">Student account {c.user.email}<br />Requested <LocalTime iso={c.createdAt.toISOString()} style="short" /></td>
                <td className="row">
                  <form action={verifyParentConsent}><input type="hidden" name="userId" value={c.user.id} /><button className="primary">Verified by phone</button></form>
                  <form action={rejectParentConsent}><input type="hidden" name="userId" value={c.user.id} /><button>Not verified — delete</button></form>
                </td>
              </tr>
            ))}
          </tbody></table>
        </>
      )}

      <h2>Upcoming sessions</h2>
      {upcoming.length === 0 ? <p className="muted">None.</p> : (
        <table><tbody>
          {upcoming.map((b) => (
            <tr key={b.id}>
              <td><LocalTime iso={b.startsAt.toISOString()} style="short" /></td>
              <td>{b.tutor.displayName}<div className="small muted">{b.topic.course.name}: {b.topic.name}</div></td>
              <td className="small">{minorInfo.get(b.studentId) ?? "Adult"}</td>
              <td>
                <form action={adminCancelBooking}><input type="hidden" name="bookingId" value={b.id} /><button className="small">Cancel + full refund</button></form>
              </td>
            </tr>
          ))}
        </tbody></table>
      )}

      <h2>Tutors</h2>
      {tutors.length === 0 && <p className="muted">No tutor applications yet. Tutors apply at /tutor.</p>}
      {tutors.map((t) => {
        const missed = t.bookings.filter((b) => b.status === "TUTOR_NO_SHOW").length;
        const held = t.bookings.filter((b) => b.status === "COMPLETED" || b.status === "STUDENT_NO_SHOW").length;
        return (
          <div key={t.id} className="card">
            <div className="row">
              <strong style={{ marginRight: "auto" }}>{t.displayName}</strong>
              <span className={`badge ${t.status === "APPROVED" ? "good" : t.status === "PENDING" ? "warn" : "bad"}`}>{t.status}</span>
              <span className="badge">★ {t.aggregateRating.toFixed(2)}</span>
            </div>
            <div className="small muted">
              {t.user.email} · {t.timezone} · {t._count.topics} topics · {held} sessions held · {missed} missed ·
              {" "}{t._count.reviews} reviews · {t._count.adminAssessments} admin assessments
            </div>
            {t.bio && <p className="small">{t.bio}</p>}
            <div className="row" style={{ marginTop: 8 }}>
              {(["APPROVED", "SUSPENDED", "PENDING"] as const).filter((s) => s !== t.status).map((s) => (
                <form key={s} action={setTutorStatus}>
                  <input type="hidden" name="tutorId" value={t.id} /><input type="hidden" name="status" value={s} />
                  <button className={s === "APPROVED" ? "primary" : ""}>{s === "APPROVED" ? "Approve" : s === "SUSPENDED" ? "Suspend" : "Set pending"}</button>
                </form>
              ))}
            </div>
            <form action={addAdminAssessment} className="row" style={{ marginTop: 8 }}>
              <input type="hidden" name="tutorId" value={t.id} />
              <select name="score" defaultValue="4" aria-label="Score">{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} / 5</option>)}</select>
              <input name="notes" placeholder="Assessment notes (e.g. observed session)" style={{ flex: 1, minWidth: 200 }} />
              <button>Add assessment</button>
            </form>
          </div>
        );
      })}

      <h2>Recent sessions — outcomes</h2>
      <p className="small muted">
        Set automatically from video-room join records (tutor never joined = missed, and the student is refunded
        automatically). Override here if needed; changes update the tutor&apos;s rating. Marking TUTOR_NO_SHOW issues a
        full refund.
      </p>
      <table>
        <thead><tr><th>When</th><th>Tutor</th><th>Topic</th><th>Joined</th><th>Outcome</th><th>Refund</th></tr></thead>
        <tbody>
          {needsOutcome.map((b) => (
            <tr key={b.id}>
              <td><LocalTime iso={b.startsAt.toISOString()} style="short" /></td>
              <td>{b.tutor.displayName}</td>
              <td>{b.topic.name}<div className="small muted">{b.topic.course.name}</div>{minorInfo.has(b.studentId) && <div className="small muted">{minorInfo.get(b.studentId)}</div>}</td>
              <td className="small">Tutor: {b.tutorJoinedAt ? "yes" : "no"}<br />Student: {b.studentJoinedAt ? "yes" : "no"}</td>
              <td>
                <form action={setBookingOutcome} className="row">
                  <input type="hidden" name="bookingId" value={b.id} />
                  <select name="status" defaultValue={b.status} aria-label="Outcome">
                    {["CONFIRMED", "COMPLETED", "STUDENT_NO_SHOW", "TUTOR_NO_SHOW"].map((s) => <option key={s}>{s}</option>)}
                  </select>
                  <button className="small">Save</button>
                </form>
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

      <h2>Question bank coverage</h2>
      <table>
        <thead><tr><th>Course</th><th>Questions</th><th>Topics with no questions</th></tr></thead>
        <tbody>
          {coverage.map((c) => {
            const total = c.topics.reduce((n, t) => n + t._count.questions, 0);
            const empty = c.topics.filter((t) => t._count.questions === 0).length;
            return <tr key={c.id}><td>{c.name}</td><td>{total}</td><td>{empty} / {c.topics.length}</td></tr>;
          })}
        </tbody>
      </table>
    </>
  );
}
