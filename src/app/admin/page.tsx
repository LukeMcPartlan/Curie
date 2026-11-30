import Link from "next/link";
import { db } from "@/lib/db";
import { LocalTime } from "@/components/LocalTime";
import { money } from "@/lib/admin-data";
import { TEST_MODE } from "@/lib/test-mode";
import { rejectParentConsent, verifyParentConsent } from "./actions";

export const dynamic = "force-dynamic";

export default async function AdminOverview() {
  const now = new Date();
  const weekAgo = new Date(now.getTime() - 7 * 86_400_000);
  const weekAhead = new Date(now.getTime() + 7 * 86_400_000);
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  const [
    pendingParents, pendingTutors, unsettled, students, parents, tutors,
    activePractice, activeAssess, answers7, upcoming7, completed7, monthBookings,
  ] = await Promise.all([
    db.consentRecord.findMany({
      where: { ageBracket: "UNDER_13", parentVerifiedAt: null, isTutorAgreement: false, user: { deletedAt: null } },
      include: { user: { select: { id: true, email: true } } },
      orderBy: { createdAt: "asc" },
    }),
    db.tutorProfile.count({ where: { status: "PENDING" } }),
    db.booking.count({ where: { status: "CONFIRMED", endsAt: { lt: new Date(now.getTime() - 60 * 60_000) } } }),
    db.user.count({ where: { role: "STUDENT", deletedAt: null } }),
    db.user.count({ where: { role: "PARENT", deletedAt: null } }),
    db.tutorProfile.count({ where: { status: "APPROVED" } }),
    db.practiceAttempt.findMany({ where: { createdAt: { gte: weekAgo } }, distinct: ["userId"], select: { userId: true } }),
    db.assessment.findMany({ where: { answers: { some: { createdAt: { gte: weekAgo } } } }, distinct: ["userId"], select: { userId: true } }),
    Promise.all([
      db.practiceAttempt.count({ where: { createdAt: { gte: weekAgo } } }),
      db.assessmentAnswer.count({ where: { createdAt: { gte: weekAgo } } }),
    ]).then(([a, b]) => a + b),
    db.booking.count({ where: { status: "CONFIRMED", startsAt: { gte: now, lt: weekAhead } } }),
    db.booking.count({ where: { status: "COMPLETED", startsAt: { gte: weekAgo } } }),
    db.booking.findMany({
      where: { createdAt: { gte: monthStart }, stripePaymentId: { not: null } },
      select: { amountCents: true, refundAmountCents: true },
    }),
  ]);
  const activeStudents = new Set([...activePractice, ...activeAssess].map((x) => x.userId)).size;
  const gross = monthBookings.reduce((n, b) => n + b.amountCents, 0);
  const refunds = monthBookings.reduce((n, b) => n + (b.refundAmountCents ?? 0), 0);
  const parentQueue = [...new Map(pendingParents.map((c) => [c.userId, c])).values()];

  const attention = [
    { n: parentQueue.length, text: "under-13 parent consents to verify by phone", href: "#verify" },
    { n: pendingTutors, text: "tutor applications to review", href: "/admin/tutors" },
    { n: unsettled, text: "finished sessions not yet settled (check the scheduled job)", href: "/admin/sessions" },
  ].filter((a) => a.n > 0);

  return (
    <>
      <h1>Overview</h1>

      <div className="stat-row">
        <div className="card"><strong>{activeStudents}</strong><span className="small muted">students active this week</span></div>
        <div className="card"><strong>{answers7}</strong><span className="small muted">questions answered this week</span></div>
        <div className="card"><strong>{completed7}</strong><span className="small muted">sessions completed this week</span></div>
        <div className="card"><strong>{upcoming7}</strong><span className="small muted">sessions in the next 7 days</span></div>
      </div>
      <div className="stat-row" style={{ marginTop: 10 }}>
        <div className="card"><strong>{students}</strong><span className="small muted">students</span></div>
        <div className="card"><strong>{parents}</strong><span className="small muted">parents</span></div>
        <div className="card"><strong>{tutors}</strong><span className="small muted">approved tutors</span></div>
        <div className="card">
          <strong>{money(gross - refunds)}</strong>
          <span className="small muted">net bookings this month{TEST_MODE ? " (simulated)" : ""}{refunds > 0 ? ` · ${money(refunds)} refunded` : ""}</span>
        </div>
      </div>

      <h2>Needs attention</h2>
      {attention.length === 0 ? <p className="muted">Nothing right now.</p> : (
        <ul>{attention.map((a) => <li key={a.text}><Link href={a.href}><strong>{a.n}</strong> {a.text}</Link></li>)}</ul>
      )}

      <h2 id="verify">Parent consent to verify (under 13)</h2>
      {parentQueue.length === 0 ? <p className="muted">None waiting.</p> : (
        <>
          <p className="small muted">
            Call the parent or guardian. Confirm they are the child&apos;s parent or guardian, explain that sessions are
            recorded and what data we keep, and get their verbal consent. Then mark verified. If you can&apos;t verify
            within a reasonable time, choose &quot;Not verified&quot; to delete the child&apos;s data (required by COPPA).
          </p>
          <table><tbody>
            {parentQueue.map((c) => (
              <tr key={c.id}>
                <td>{c.parentName}<div className="small muted">{c.parentPhone}</div></td>
                <td className="small muted">Student account <Link href={`/admin/users/${c.user.id}`}>{c.user.email}</Link><br />Requested <LocalTime iso={c.createdAt.toISOString()} style="short" /></td>
                <td className="row">
                  <form action={verifyParentConsent}><input type="hidden" name="userId" value={c.user.id} /><button className="primary">Verified by phone</button></form>
                  <form action={rejectParentConsent}><input type="hidden" name="userId" value={c.user.id} /><button>Not verified — delete</button></form>
                </td>
              </tr>
            ))}
          </tbody></table>
        </>
      )}
    </>
  );
}
