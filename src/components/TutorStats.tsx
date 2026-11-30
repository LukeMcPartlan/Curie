import { db } from "@/lib/db";
import { categoryStats, STATS_BLOCK } from "@/lib/tutor-stats";

/**
 * A tutor's sessions and reviews by class. Review averages and written feedback
 * are released in blocks of 10 sessions per class to keep students anonymous.
 * `showLive` (admins only) adds the live, unbatched figures.
 */
export async function TutorStats({ tutorId, showLive }: { tutorId: string; showLive?: boolean }) {
  const bookings = await db.booking.findMany({
    where: { tutorId, status: { in: ["COMPLETED", "TUTOR_NO_SHOW", "STUDENT_NO_SHOW", "CONFIRMED"] } },
    include: { topic: { include: { course: true } }, review: true },
  });
  const completed = bookings.filter((b) => b.status === "COMPLETED");
  const stats = categoryStats(
    completed.map((b) => ({
      id: b.id,
      category: b.topic.course.name,
      startsAt: b.startsAt,
      rating: b.review?.rating ?? null,
      comment: b.review?.comment ?? null,
    })),
  );
  const missed = bookings.filter((b) => b.status === "TUTOR_NO_SHOW").length;
  const studentNoShows = bookings.filter((b) => b.status === "STUDENT_NO_SHOW").length;
  const upcoming = bookings.filter((b) => b.status === "CONFIRMED" && b.startsAt > new Date()).length;

  // Completed sessions per topic within each class
  const byTopic = new Map<string, Map<string, number>>();
  for (const b of completed) {
    const m = byTopic.get(b.topic.course.name) ?? new Map<string, number>();
    m.set(b.topic.name, (m.get(b.topic.name) ?? 0) + 1);
    byTopic.set(b.topic.course.name, m);
  }

  return (
    <>
      <div className="stat-row">
        <div className="card"><strong>{completed.length}</strong><span className="small muted">completed sessions</span></div>
        <div className="card"><strong>{upcoming}</strong><span className="small muted">upcoming</span></div>
        <div className="card"><strong>{missed}</strong><span className="small muted">missed by you</span></div>
        <div className="card"><strong>{studentNoShows}</strong><span className="small muted">student no-shows</span></div>
      </div>

      <h2>By class</h2>
      <p className="small muted">
        To keep reviews anonymous, your review average and feedback for each class update once every {STATS_BLOCK} completed
        sessions in that class. Feedback is shown in no particular order.
      </p>
      {stats.length === 0 ? <p className="muted">No completed sessions yet.</p> : (
        <div style={{ overflowX: "auto" }}>
          <table>
            <thead><tr><th>Class</th><th>Completed</th><th>Review average</th><th>Next update</th>{showLive && <th>Live average (admin)</th>}</tr></thead>
            <tbody>
              {stats.map((s) => {
                const live = completed.filter((b) => b.topic.course.name === s.category && b.review);
                const liveAvg = live.length ? live.reduce((n, b) => n + b.review!.rating, 0) / live.length : null;
                return (
                  <tr key={s.category}>
                    <td>{s.category}</td>
                    <td>{s.completed}</td>
                    <td>{s.average != null ? <>★ {s.average.toFixed(2)} <span className="small muted">({s.reviewCount} reviews, first {s.released} sessions)</span></> : <span className="muted small">After {STATS_BLOCK} sessions</span>}</td>
                    <td className="small muted">in {s.nextUpdateIn} session{s.nextUpdateIn === 1 ? "" : "s"}</td>
                    {showLive && <td>{liveAvg != null ? `★ ${liveAvg.toFixed(2)} (${live.length})` : "—"}</td>}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {stats.map((s) => (
        <details key={s.category} className="card">
          <summary><strong>{s.category}</strong> <span className="small muted">— sessions by topic{s.feedback.length ? ` and ${s.feedback.length} feedback comment${s.feedback.length === 1 ? "" : "s"}` : ""}</span></summary>
          <table style={{ marginTop: 8 }}><tbody>
            {[...(byTopic.get(s.category) ?? new Map()).entries()].sort((a, b) => b[1] - a[1]).map(([topic, n]) => (
              <tr key={topic}><td>{topic}</td><td>{n}</td></tr>
            ))}
          </tbody></table>
          {s.feedback.length > 0 && (
            <>
              <h3 style={{ fontSize: "1rem" }}>Student feedback</h3>
              {s.feedback.map((f, i) => <blockquote key={i} className="small" style={{ margin: "8px 0", paddingLeft: 12, borderLeft: "3px solid var(--border)" }}>{f}</blockquote>)}
            </>
          )}
        </details>
      ))}
    </>
  );
}
