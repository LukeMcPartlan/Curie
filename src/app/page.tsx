import Link from "next/link";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function Home() {
  const courses = await db.course.findMany({
    where: { active: true },
    orderBy: [{ kind: "desc" }, { subject: "asc" }, { name: "asc" }],
    include: { _count: { select: { questions: { where: { active: true } } } } },
  });
  const groups = [
    { title: "NYS Regents — Math", items: courses.filter((c) => c.kind === "REGENTS" && c.subject === "MATH") },
    { title: "NYS Regents — Science", items: courses.filter((c) => c.kind === "REGENTS" && c.subject === "SCIENCE") },
    { title: "AP — Math", items: courses.filter((c) => c.kind === "AP" && c.subject === "MATH") },
    { title: "AP — Science", items: courses.filter((c) => c.kind === "AP" && c.subject === "SCIENCE") },
  ];
  return (
    <>
      <h1>What class do you need help with?</h1>
      <p className="muted">
        Pick your class. A short adaptive check walks through the course one topic at a time
        to find exactly what to work on. Then practice, or book a 1-on-1 tutor for that topic.
      </p>
      <p className="small muted">We only store your email address — no names, no tracking.</p>
      {groups.map((g) => (
        <section key={g.title}>
          <h2>{g.title}</h2>
          <div className="grid">
            {g.items.map((c) => (
              <Link key={c.id} href={`/courses/${c.slug}`} className="card" style={{ textDecoration: "none", color: "inherit" }}>
                <strong>{c.name}</strong>
                <div className="small muted">
                  {c._count.questions ? `${c._count.questions} questions` : "Question bank coming soon"}
                </div>
                {c.note && <div className="small muted">{c.note}</div>}
              </Link>
            ))}
          </div>
        </section>
      ))}
      <p className="small muted" style={{ marginTop: 40 }}>
        Are you a teacher or tutor? <Link href="/tutor">Apply to tutor with us</Link>.
      </p>
    </>
  );
}
