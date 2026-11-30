import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireOnboarded } from "@/lib/consent";
import { studentProgress } from "@/lib/progress";
import { formatDuration } from "@/lib/time";
import { LocalTime } from "@/components/LocalTime";
import { CourseCounts, SquaresLegend, TopicSquares } from "@/components/TopicSquares";

export const dynamic = "force-dynamic";

export default async function Dashboard() {
  const user = await requireOnboarded("/dashboard");
  if (user.role === "PARENT") redirect("/parent");
  if (user.role === "TUTOR") redirect("/tutor");

  const [{ courses, time }, bookings] = await Promise.all([
    studentProgress(user.id),
    db.booking.findMany({
      where: { studentId: user.id, status: { in: ["CONFIRMED", "COMPLETED"] } },
      include: { topic: { include: { course: true } }, review: true },
      orderBy: { startsAt: "desc" },
      take: 20,
    }),
  ]);
  const now = new Date();
  const upcoming = bookings.filter((b) => b.status === "CONFIRMED" && b.endsAt > now).reverse();
  const past = bookings.filter((b) => b.endsAt <= now);

  return (
    <>
      <h1>My work</h1>
      <p className="small muted">Signed in as {user.email}</p>

      {upcoming.length > 0 && (
        <>
          <h2>Upcoming sessions</h2>
          {upcoming.map((b) => (
            <div key={b.id} className="card row">
              <div style={{ marginRight: "auto" }}>
                <strong>{b.topic.name}</strong> <span className="muted small">({b.topic.course.name})</span><br />
                <LocalTime iso={b.startsAt.toISOString()} />
              </div>
              <Link className="btn primary" href={`/bookings/${b.id}`}>Details / join</Link>
            </div>
          ))}
        </>
      )}

      <h2>My classes</h2>
      {courses.length === 0 ? (
        <div className="card">
          <p>You haven&apos;t started a class yet.</p>
          <Link className="btn primary" href="/">Choose a class</Link>
        </div>
      ) : (
        <>
          <SquaresLegend />
          {courses.map((c) => (
            <div key={c.id} className="card class-card">
              <div className="row">
                <h3 style={{ marginRight: "auto" }}>{c.name}</h3>
                <Link className="small" href={`/courses/${c.slug}`}>Assessment &amp; topic list</Link>
              </div>
              <TopicSquares course={c} linkTopics />
              <CourseCounts c={c} />
            </div>
          ))}
          <p className="small muted">Click a square to practice that topic. <Link href="/">Add another class</Link></p>
        </>
      )}

      <div className="stat-row" style={{ marginTop: 20 }}>
        <div className="card"><strong>{time.questionsAnswered}</strong><span className="small muted">questions answered</span></div>
        <div className="card"><strong>{formatDuration(time.secondsOnQuestions)}</strong><span className="small muted">on questions</span></div>
        <div className="card"><strong>{formatDuration(time.secondsInLessons)}</strong><span className="small muted">in tutoring sessions</span></div>
      </div>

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
