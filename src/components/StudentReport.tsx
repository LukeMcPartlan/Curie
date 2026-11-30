import { db } from "@/lib/db";
import { studentProgress } from "@/lib/progress";
import { formatDuration } from "@/lib/time";
import { LocalTime } from "./LocalTime";
import { CourseCounts, SquaresLegend, TopicSquares } from "./TopicSquares";

const STATUS_TEXT: Record<string, string> = {
  CONFIRMED: "Scheduled",
  COMPLETED: "Completed",
  STUDENT_NO_SHOW: "Student missed",
  TUTOR_NO_SHOW: "Tutor missed (refunded)",
  CANCELLED: "Cancelled",
};

/**
 * Read-only progress report for one student: classes with topic squares, time
 * on questions and in lessons, and sessions with recordings. Shown to linked
 * parents and to admins; `recordingHref` decides which (logged) viewer route
 * the Watch links use.
 */
export async function StudentReport({ studentId, recordingHref }: { studentId: string; recordingHref: (recordingId: string) => string }) {
  const [{ courses, time }, bookings] = await Promise.all([
    studentProgress(studentId),
    db.booking.findMany({
      where: { studentId, status: { in: ["CONFIRMED", "COMPLETED", "STUDENT_NO_SHOW", "TUTOR_NO_SHOW", "CANCELLED"] } },
      include: {
        topic: { include: { course: true } },
        tutor: { select: { displayName: true } },
        recordings: { where: { status: "COMPLETE" }, orderBy: { startedAt: "asc" }, select: { id: true, durationSec: true, retainUntil: true } },
      },
      orderBy: { startsAt: "desc" },
      take: 50,
    }),
  ]);

  return (
    <>
      <div className="stat-row">
        <div className="card"><strong>{time.questionsAnswered}</strong><span className="small muted">questions answered</span></div>
        <div className="card"><strong>{formatDuration(time.secondsOnQuestions)}</strong><span className="small muted">time on questions</span></div>
        <div className="card"><strong>{time.lessonsAttended}</strong><span className="small muted">tutoring sessions attended</span></div>
        <div className="card"><strong>{formatDuration(time.secondsInLessons)}</strong><span className="small muted">time in sessions</span></div>
      </div>

      <h2>Classes</h2>
      {courses.length === 0 ? <p className="muted">No classes started yet.</p> : (
        <>
          <SquaresLegend />
          {courses.map((c) => (
            <div key={c.id} className="card class-card">
              <div className="row">
                <h3 style={{ marginRight: "auto" }}>{c.name}</h3>
                <span className="small muted">{formatDuration(c.secondsOnQuestions)} on questions</span>
              </div>
              <TopicSquares course={c} />
              <CourseCounts c={c} />
              <details className="small" style={{ marginTop: 8 }}>
                <summary>Topic details</summary>
                <table><tbody>
                  {c.topics.map((t) => (
                    <tr key={t.id}>
                      <td><span className={`sq ${t.mastery}`} style={{ width: 14, height: 14 }} aria-hidden /></td>
                      <td>{t.order + 1}. {t.name}</td>
                      <td className="muted">{t.answered ? `${t.correct}/${t.answered} correct` : "—"}</td>
                    </tr>
                  ))}
                </tbody></table>
              </details>
            </div>
          ))}
        </>
      )}

      <h2>Tutoring sessions</h2>
      {bookings.length === 0 ? <p className="muted">No sessions yet.</p> : (
        <div style={{ overflowX: "auto" }}>
          <table>
            <thead><tr><th>When</th><th>Topic</th><th>Tutor</th><th>Status</th><th>Time in session</th><th>Recording</th></tr></thead>
            <tbody>
              {bookings.map((b) => (
                <tr key={b.id}>
                  <td><LocalTime iso={b.startsAt.toISOString()} style="short" /></td>
                  <td>{b.topic.name}<div className="small muted">{b.topic.course.name}</div></td>
                  <td>{b.tutor.displayName}</td>
                  <td>{STATUS_TEXT[b.status] ?? b.status}</td>
                  <td>{b.studentSecondsInRoom ? formatDuration(b.studentSecondsInRoom) : "—"}</td>
                  <td>
                    {b.recordings.length === 0 ? <span className="muted small">—</span> : b.recordings.map((r, i) => (
                      <div key={r.id}>
                        <a href={recordingHref(r.id)} target="_blank" rel="noreferrer">Watch{b.recordings.length > 1 ? ` part ${i + 1}` : ""}</a>
                        {r.retainUntil && <span className="small muted"> · until <LocalTime iso={r.retainUntil.toISOString()} style="short" /></span>}
                      </div>
                    ))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
