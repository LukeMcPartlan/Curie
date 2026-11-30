import { db } from "@/lib/db";
import { requireRole } from "@/lib/session";
import { LocalTime } from "@/components/LocalTime";
import { addAdminAssessment, setBookingOutcome, setTutorStatus } from "./actions";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  await requireRole("ADMIN");
  const [tutors, needsOutcome, coverage] = await Promise.all([
    db.tutorProfile.findMany({
      include: {
        user: { select: { email: true } },
        _count: { select: { topics: true, reviews: true, adminAssessments: true } },
        bookings: { select: { status: true } },
      },
      orderBy: [{ status: "asc" }, { aggregateRating: "desc" }],
    }),
    db.booking.findMany({
      where: { status: { in: ["CONFIRMED", "COMPLETED", "STUDENT_NO_SHOW", "TUTOR_NO_SHOW"] }, endsAt: { lt: new Date() } },
      include: { tutor: true, topic: { include: { course: true } } },
      orderBy: { startsAt: "desc" },
      take: 30,
    }),
    db.course.findMany({
      orderBy: { name: "asc" },
      include: { topics: { include: { _count: { select: { questions: { where: { active: true } } } } } } },
    }),
  ]);

  return (
    <>
      <h1>Admin</h1>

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
        Set automatically from video-room join records (tutor never joined = missed). Override here if needed;
        changes update the tutor&apos;s rating.
      </p>
      <table>
        <thead><tr><th>When</th><th>Tutor</th><th>Topic</th><th>Joined</th><th>Outcome</th></tr></thead>
        <tbody>
          {needsOutcome.map((b) => (
            <tr key={b.id}>
              <td><LocalTime iso={b.startsAt.toISOString()} style="short" /></td>
              <td>{b.tutor.displayName}</td>
              <td>{b.topic.name}<div className="small muted">{b.topic.course.name}</div></td>
              <td className="small">Tutor: {b.tutorJoinedAt ? "yes" : "no"}<br />Student: {b.studentJoinedAt ? "yes" : "no"}</td>
              <td>
                <form action={setBookingOutcome} className="row">
                  <input type="hidden" name="bookingId" value={b.id} />
                  <select name="status" defaultValue={b.status} aria-label="Outcome">
                    {["CONFIRMED", "COMPLETED", "STUDENT_NO_SHOW", "TUTOR_NO_SHOW", "CANCELLED"].map((s) => <option key={s}>{s}</option>)}
                  </select>
                  <button className="small">Save</button>
                </form>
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
