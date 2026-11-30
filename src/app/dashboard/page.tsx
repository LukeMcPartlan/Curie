import Link from "next/link";
import { db } from "@/lib/db";
import { requireOnboarded } from "@/lib/consent";
import { LocalTime } from "@/components/LocalTime";

export const dynamic = "force-dynamic";

export default async function Dashboard() {
  const user = await requireOnboarded("/dashboard");
  const [reviewTopics, bookings, assessments] = await Promise.all([
    db.studentReviewTopic.findMany({
      where: { userId: user.id, resolved: false },
      include: { topic: { include: { course: true } } },
      orderBy: [{ topic: { course: { name: "asc" } } }, { topic: { order: "asc" } }],
    }),
    db.booking.findMany({
      where: { studentId: user.id, status: { in: ["CONFIRMED", "COMPLETED"] } },
      include: { topic: { include: { course: true } }, review: true },
      orderBy: { startsAt: "desc" },
      take: 20,
    }),
    db.assessment.findMany({ where: { userId: user.id }, include: { course: true }, orderBy: { createdAt: "desc" } }),
  ]);
  const now = new Date();
  const upcoming = bookings.filter((b) => b.status === "CONFIRMED" && b.endsAt > now).reverse();
  const past = bookings.filter((b) => b.endsAt <= now);
  const courses = [...new Map(assessments.map((a) => [a.course.slug, a.course])).values()];

  return (
    <>
      <h1>My work</h1>
      <p className="small muted">Signed in as {user.email}</p>

      <h2>Upcoming sessions</h2>
      {upcoming.length ? upcoming.map((b) => (
        <div key={b.id} className="card row">
          <div style={{ marginRight: "auto" }}>
            <strong>{b.topic.name}</strong> <span className="muted small">({b.topic.course.name})</span><br />
            <LocalTime iso={b.startsAt.toISOString()} />
          </div>
          <Link className="btn primary" href={`/bookings/${b.id}`}>Details / join</Link>
        </div>
      )) : <p className="muted">None yet.</p>}

      <h2>Topics to review</h2>
      {reviewTopics.length ? (
        <table>
          <tbody>
            {reviewTopics.map((r) => (
              <tr key={r.id}>
                <td>{r.topic.name}<div className="small muted">{r.topic.course.name}</div></td>
                <td>{r.reason === "FLAGGED_BY_STUDENT" ? <span className="badge warn">Flagged</span> : <span className="badge bad">Missed</span>}</td>
                <td className="row">
                  <Link href={`/practice/${r.topicId}`}>Practice</Link>
                  <Link href={`/book/${r.topicId}`}>Book a tutor</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : <p className="muted">Nothing flagged. <Link href="/">Take an assessment</Link> to find what to work on.</p>}

      {courses.length > 0 && (<>
        <h2>My classes</h2>
        <div className="row">{courses.map((c) => <Link key={c.slug} className="btn" href={`/courses/${c.slug}`}>{c.name}</Link>)}</div>
      </>)}

      {past.length > 0 && (<>
        <h2>Past sessions</h2>
        {past.map((b) => (
          <div key={b.id} className="card row">
            <div style={{ marginRight: "auto" }}>
              {b.topic.name} — <LocalTime iso={b.startsAt.toISOString()} style="short" />
            </div>
            {b.review ? <span className="badge good">Reviewed ★{b.review.rating}</span>
              : <Link href={`/bookings/${b.id}`}>Leave a review</Link>}
          </div>
        ))}
      </>)}
    </>
  );
}
