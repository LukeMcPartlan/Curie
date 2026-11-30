import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireOnboarded } from "@/lib/consent";
import { studentProgress } from "@/lib/progress";
import { formatDuration } from "@/lib/time";
import { CourseCounts, SquaresLegend, TopicSquares } from "@/components/TopicSquares";
import { LinkForm } from "./LinkForm";
import { renameStudent, unlinkStudent } from "./actions";

export const dynamic = "force-dynamic";

export default async function ParentHome() {
  const user = await requireOnboarded("/parent");
  if (user.role !== "PARENT" && user.role !== "ADMIN") redirect("/dashboard");
  const links = await db.parentLink.findMany({
    where: { parentId: user.id },
    include: { student: { select: { id: true, email: true, deletedAt: true } } },
    orderBy: { createdAt: "asc" },
  });
  const reports = await Promise.all(links.map(async (l) => ({ link: l, ...(await studentProgress(l.studentId)) })));

  return (
    <>
      <h1>My students</h1>
      <p className="small muted">Signed in as {user.email}</p>

      {reports.length > 0 && <SquaresLegend />}
      {reports.map(({ link, courses, time }) => (
        <div key={link.id} className="card">
          <div className="row">
            <div style={{ marginRight: "auto" }}>
              <h2 style={{ margin: 0 }}>{link.label ?? "Student"}</h2>
              <span className="small muted">{link.student.deletedAt ? "This student deleted their account." : link.student.email}</span>
            </div>
            <Link className="btn primary" href={`/parent/students/${link.studentId}`}>Full progress &amp; sessions</Link>
          </div>
          {courses.length === 0 ? <p className="muted">No classes started yet.</p> : courses.map((c) => (
            <div key={c.id} style={{ marginTop: 12 }}>
              <strong>{c.name}</strong>
              <TopicSquares course={c} />
              <CourseCounts c={c} />
            </div>
          ))}
          <p className="small" style={{ marginTop: 12 }}>
            {formatDuration(time.secondsOnQuestions)} on practice questions · {time.lessonsAttended} tutoring session{time.lessonsAttended === 1 ? "" : "s"} ({formatDuration(time.secondsInLessons)})
          </p>
          <details className="small">
            <summary>Rename or remove</summary>
            <div className="row" style={{ marginTop: 8 }}>
              <form action={renameStudent} className="row">
                <input type="hidden" name="linkId" value={link.id} />
                <input name="label" defaultValue={link.label ?? ""} placeholder="Nickname" aria-label="Nickname" />
                <button className="small">Save name</button>
              </form>
              <form action={unlinkStudent}>
                <input type="hidden" name="linkId" value={link.id} />
                <button className="small">Remove this student</button>
              </form>
            </div>
          </details>
        </div>
      ))}

      <h2>{reports.length ? "Link another student" : "Link your student"}</h2>
      <LinkForm />
    </>
  );
}
