import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { LocalTime } from "@/components/LocalTime";
import { CancelButton } from "@/components/CancelButton";
import { addAvailability, applyOrUpdateProfile, removeAvailability, setCourseTopics, setReminderPrefs } from "./actions";
import { Markdown } from "@/components/Markdown";
import { emailConfigured, smsConfigured } from "@/lib/notify";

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
            <span>I understand and agree that my tutoring sessions may be recorded for student safety and quality review, and that recordings can be viewed by Curie administrators and by the student&apos;s linked parent or guardian.</span>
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
      bookings: {
        where: { status: { in: ["CONFIRMED", "COMPLETED", "STUDENT_NO_SHOW", "TUTOR_NO_SHOW"] } },
        include: { topic: { include: { course: true } }, contextQuestion: { select: { stem: true, sourceExam: true, sourceAdministration: true, sourceQuestionNumber: true } } },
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
  const completed = p.bookings.filter((b) => b.status === "COMPLETED").length;
  const missed = p.bookings.filter((b) => b.status === "TUTOR_NO_SHOW").length;

  return (
    <>
      <h1>Tutor dashboard</h1>
      {p.status === "PENDING" && <p className="feedback bad">Your application is awaiting administrator approval. You can set up topics and availability now.</p>}
      {p.status === "SUSPENDED" && <p className="feedback bad">Your account is suspended and can&apos;t receive bookings.</p>}

      <div className="card row">
        <div style={{ marginRight: "auto" }}>
          <strong>{completed}</strong> completed session{completed === 1 ? "" : "s"}
          {missed > 0 && <> · <strong>{missed}</strong> missed</>}
          <div className="small muted">Review averages and feedback by class are on your stats page.</div>
        </div>
        <Link className="btn" href="/tutor/stats">My stats &amp; feedback</Link>
      </div>

      <h2>Upcoming sessions</h2>
      {upcoming.length ? upcoming.map((b) => (
        <div key={b.id} className="card row">
          <div style={{ marginRight: "auto" }}>
            <strong>{b.topic.name}</strong> <span className="small muted">({b.topic.course.name})</span><br />
            <LocalTime iso={b.startsAt.toISOString()} />
            {b.contextQuestion && (
              <details className="small" style={{ marginTop: 6 }}>
                <summary>The student asked for help with this question</summary>
                <div className="card" style={{ marginTop: 6 }}>
                  <Markdown>{b.contextQuestion.stem}</Markdown>
                  <div className="citation">{b.contextQuestion.sourceExam}, {b.contextQuestion.sourceAdministration}, Q{b.contextQuestion.sourceQuestionNumber}</div>
                </div>
              </details>
            )}
          </div>
          <Link className="btn primary" href={`/session/${b.id}`}>Join</Link>
          <CancelButton
            bookingId={b.id}
            label="Cancel"
            confirmText="Cancel this session? The student will get a full refund. Tutor cancellations are reviewed by the administrator."
          />
        </div>
      )) : <p className="muted">No upcoming sessions.</p>}

      <h2>Session reminders</h2>
      <form action={setReminderPrefs} className="card">
        <p className="small muted" style={{ marginTop: 0 }}>
          Email: 24 hours, 1 hour, and 15 minutes before each session. Text: 1 hour and 15 minutes before.
        </p>
        <label className="check"><input type="checkbox" name="emailReminders" defaultChecked={p.emailReminders} /> Email reminders to {user.email}</label>
        <label htmlFor="phone">Mobile number for text reminders</label>
        <input id="phone" name="phone" type="tel" defaultValue={p.phone ?? ""} placeholder="(555) 555-5555" />
        <label className="check">
          <input type="checkbox" name="smsOptIn" defaultChecked={p.smsOptIn} />
          <span>
            Text me session reminders at this number. Message and data rates may apply. About 2 messages per session.
            Reply STOP to opt out, HELP for help.
          </span>
        </label>
        {(!emailConfigured || !smsConfigured) && (
          <p className="small muted">
            Note: {!emailConfigured && "email"}{!emailConfigured && !smsConfigured && " and "}{!smsConfigured && "text"} delivery
            isn&apos;t switched on for this site yet, so those reminders are logged instead of sent.
          </p>
        )}
        <button className="primary">Save reminder settings</button>
      </form>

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
