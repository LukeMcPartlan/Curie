import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { computeRating } from "@/lib/rating";
import { LocalTime } from "@/components/LocalTime";
import { CancelButton } from "@/components/CancelButton";
import { addAvailability, applyOrUpdateProfile, removeAvailability, setCourseTopics } from "./actions";

export const dynamic = "force-dynamic";
const DAYS = ["", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

function ProfileForm({ p }: { p?: { displayName: string; bio: string; timezone: string } }) {
  return (
    <form action={applyOrUpdateProfile}>
      <label htmlFor="displayName">Display name (shown to students)</label>
      <input id="displayName" name="displayName" required defaultValue={p?.displayName} />
      <label htmlFor="bio">Bio</label>
      <textarea id="bio" name="bio" rows={4} style={{ width: "100%" }} defaultValue={p?.bio} />
      <label htmlFor="timezone">Your timezone</label>
      <input id="timezone" name="timezone" defaultValue={p?.timezone ?? "America/New_York"} />
      {!p && (
        <>
          <label className="check"><input type="checkbox" name="isAdult" required /> I am 18 or older.</label>
          <label className="check">
            <input type="checkbox" name="acceptedTerms" required />
            <span>
              I agree to the <Link href="/terms" target="_blank">Terms of Service</Link> (including the conduct and
              safety rules) and the <Link href="/privacy" target="_blank">Privacy Policy</Link>. I will keep all contact
              with students on the platform.
            </span>
          </label>
          <label className="check">
            <input type="checkbox" name="recordingConsent" required />
            <span>I understand and agree that my tutoring sessions may be recorded for student safety and quality review.</span>
          </label>
          <p className="small muted">Approved tutors may be asked to complete a background check.</p>
        </>
      )}
      <div style={{ marginTop: 10 }}><button className="primary">{p ? "Save profile" : "Apply to tutor"}</button></div>
    </form>
  );
}

export default async function TutorPage() {
  const user = await requireUser("/tutor");
  const p = await db.tutorProfile.findUnique({
    where: { userId: user.id },
    include: {
      topics: true,
      availability: { orderBy: [{ dayOfWeek: "asc" }, { startMinute: "asc" }] },
      reviews: { select: { rating: true } },
      adminAssessments: { orderBy: { createdAt: "desc" }, select: { score: true } },
      bookings: {
        where: { status: { in: ["CONFIRMED", "COMPLETED", "STUDENT_NO_SHOW", "TUTOR_NO_SHOW"] } },
        include: { topic: { include: { course: true } } },
        orderBy: { startsAt: "asc" },
      },
    },
  });

  if (!p) {
    return (
      <>
        <h1>Tutor with us</h1>
        <p className="muted">Apply below. An administrator reviews every tutor before they can be booked.</p>
        <div className="card"><ProfileForm /></div>
      </>
    );
  }

  const courses = await db.course.findMany({ include: { topics: { orderBy: { order: "asc" } } }, orderBy: { name: "asc" } });
  const mine = new Set(p.topics.map((t) => t.topicId));
  const now = new Date();
  const upcoming = p.bookings.filter((b) => b.status === "CONFIRMED" && b.endsAt > now);
  const r = computeRating({
    reviewScores: p.reviews.map((x) => x.rating),
    adminScores: p.adminAssessments.map((x) => x.score),
    heldSessions: p.bookings.filter((b) => b.status === "COMPLETED" || b.status === "STUDENT_NO_SHOW").length,
    missedSessions: p.bookings.filter((b) => b.status === "TUTOR_NO_SHOW").length,
  });

  return (
    <>
      <h1>Tutor dashboard</h1>
      {p.status === "PENDING" && <p className="feedback bad">Your application is awaiting administrator approval. You can set up topics and availability now.</p>}
      {p.status === "SUSPENDED" && <p className="feedback bad">Your account is suspended and can&apos;t receive bookings.</p>}

      <div className="card">
        <strong>Rating: {r.aggregate.toFixed(2)} / 5</strong>
        <div className="small muted">
          Student reviews {r.reviews.toFixed(2)} ({p.reviews.length}) · Admin assessments {r.admin.toFixed(2)} ({p.adminAssessments.length}) ·
          Reliability {(r.reliability * 100).toFixed(0)}%
        </div>
      </div>

      <h2>Upcoming sessions</h2>
      {upcoming.length ? upcoming.map((b) => (
        <div key={b.id} className="card row">
          <div style={{ marginRight: "auto" }}>
            <strong>{b.topic.name}</strong> <span className="small muted">({b.topic.course.name})</span><br />
            <LocalTime iso={b.startsAt.toISOString()} />
          </div>
          <Link className="btn primary" href={`/session/${b.id}`}>Join</Link>
          <CancelButton
            bookingId={b.id}
            label="Cancel"
            confirmText="Cancel this session? The student will get a full refund. Tutor cancellations are reviewed by the administrator."
          />
        </div>
      )) : <p className="muted">No upcoming sessions.</p>}

      <h2>Weekly availability <span className="small muted">({p.timezone})</span></h2>
      <div className="card">
        {p.availability.length ? (
          <table><tbody>
            {p.availability.map((a) => (
              <tr key={a.id}>
                <td>{DAYS[a.dayOfWeek]}</td><td>{hhmm(a.startMinute)}–{hhmm(a.endMinute)}</td>
                <td><form action={removeAvailability}><input type="hidden" name="id" value={a.id} /><button className="small">Remove</button></form></td>
              </tr>
            ))}
          </tbody></table>
        ) : <p className="muted">No availability yet.</p>}
        <form action={addAvailability} style={{ marginTop: 12 }}>
          <div className="row">
            {DAYS.slice(1).map((d, i) => (
              <label key={d} style={{ display: "inline", fontWeight: 400 }}><input type="checkbox" name="dayOfWeek" value={i + 1} /> {d}</label>
            ))}
          </div>
          <div className="row" style={{ marginTop: 8 }}>
            <input type="time" name="start" required step={1800} defaultValue="16:00" /> to
            <input type="time" name="end" required step={1800} defaultValue="19:00" />
            <button className="primary">Add</button>
          </div>
        </form>
      </div>

      <h2>Topics I can tutor</h2>
      {courses.map((c) => (
        <details key={c.id} className="card">
          <summary><strong>{c.name}</strong> <span className="small muted">({c.topics.filter((t) => mine.has(t.id)).length}/{c.topics.length})</span></summary>
          <form action={setCourseTopics}>
            <input type="hidden" name="courseId" value={c.id} />
            {c.topics.map((t) => (
              <label key={t.id} style={{ fontWeight: 400, margin: "4px 0" }}>
                <input type="checkbox" name="topicId" value={t.id} defaultChecked={mine.has(t.id)} /> {t.name}
              </label>
            ))}
            <button className="primary" style={{ marginTop: 8 }}>Save {c.name} topics</button>
          </form>
        </details>
      ))}

      <h2>Profile</h2>
      <div className="card"><ProfileForm p={p} /></div>
    </>
  );
}
