import Link from "next/link";
import { db } from "@/lib/db";
import { addAdminAssessment, setTutorStatus } from "../actions";

export const dynamic = "force-dynamic";

export default async function AdminTutors() {
  const tutors = await db.tutorProfile.findMany({
    include: {
      user: { select: { id: true, email: true } },
      _count: { select: { topics: true, reviews: true, adminAssessments: true } },
      bookings: { select: { status: true } },
    },
    orderBy: [{ status: "asc" }, { aggregateRating: "desc" }],
  });

  return (
    <>
      <h1>Tutors</h1>
      <p className="small muted">
        Pending applications are listed first. The rating (★) decides who gets matched first: 50% student reviews, 30%
        your assessments, 20% attendance. Tutors only see their review averages in blocks of 10 sessions.
      </p>
      {tutors.length === 0 && <p className="muted">No tutor applications yet. Tutors apply at /tutor.</p>}
      {tutors.map((t) => {
        const missed = t.bookings.filter((b) => b.status === "TUTOR_NO_SHOW").length;
        const held = t.bookings.filter((b) => b.status === "COMPLETED" || b.status === "STUDENT_NO_SHOW").length;
        return (
          <div key={t.id} className="card">
            <div className="row">
              <strong style={{ marginRight: "auto" }}><Link href={`/admin/users/${t.user.id}`}>{t.displayName}</Link></strong>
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
    </>
  );
}
