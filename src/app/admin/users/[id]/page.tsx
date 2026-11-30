import Link from "next/link";
import { notFound } from "next/navigation";
import { revalidatePath } from "next/cache";
import { Role } from "@prisma/client";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/session";
import { LocalTime } from "@/components/LocalTime";
import { StudentReport } from "@/components/StudentReport";
import { TutorStats } from "@/components/TutorStats";

export const dynamic = "force-dynamic";

const AGE: Record<string, string> = { ADULT: "18 or older", TEEN: "13–17", UNDER_13: "Under 13" };

export default async function AdminUserPage({ params }: { params: Promise<{ id: string }> }) {
  await requireRole("ADMIN");
  const { id } = await params;
  const u = await db.user.findUnique({
    where: { id },
    include: {
      accounts: { select: { provider: true } },
      consents: { orderBy: { createdAt: "desc" } },
      tutorProfile: true,
      childLinks: { include: { student: { select: { id: true, email: true } } } },
      parentLinks: { include: { parent: { select: { id: true, email: true } } } },
    },
  });
  if (!u) notFound();

  async function changeRole(fd: FormData) {
    "use server";
    const admin = await requireRole("ADMIN");
    const role = fd.get("role") as Role;
    if (!["STUDENT", "PARENT", "TUTOR", "ADMIN"].includes(role) || id === admin.id) return;
    await db.user.update({ where: { id }, data: { role } });
    revalidatePath(`/admin/users/${id}`);
  }

  return (
    <>
      <div className="small"><Link href="/admin/users">← Users</Link></div>
      <h1 style={{ overflowWrap: "anywhere" }}>{u.email}</h1>

      <div className="card">
        <div className="row">
          <span className="badge">{u.role.toLowerCase()}</span>
          <span className="small muted">Joined <LocalTime iso={u.createdAt.toISOString()} style="short" /> · Sign-in: {u.accounts.map((a) => a.provider).join(", ") || "test login"}</span>
          {u.deletedAt && <span className="badge bad">Deleted account</span>}
        </div>
        <form action={changeRole} className="row" style={{ marginTop: 10 }}>
          <label htmlFor="role" style={{ margin: 0 }}>Account type</label>
          <select id="role" name="role" defaultValue={u.role}>
            {["STUDENT", "PARENT", "TUTOR", "ADMIN"].map((r) => <option key={r} value={r}>{r.toLowerCase()}</option>)}
          </select>
          <button className="small">Change</button>
        </form>
      </div>

      {u.consents.length > 0 && (
        <>
          <h2>Consents</h2>
          <div style={{ overflowX: "auto" }}>
            <table>
              <thead><tr><th>Date</th><th>Terms</th><th>Type</th><th>Parent / guardian</th></tr></thead>
              <tbody>
                {u.consents.map((c) => (
                  <tr key={c.id}>
                    <td className="small"><LocalTime iso={c.createdAt.toISOString()} style="short" /></td>
                    <td className="small">{c.termsVersion}{c.recordingConsent ? " · recording OK" : ""}</td>
                    <td className="small">{c.isTutorAgreement ? "Tutor agreement" : c.isParentAccount ? "Parent account" : `Student, ${AGE[c.ageBracket]}`}</td>
                    <td className="small">
                      {c.parentName ? <>{c.parentName}, {c.parentPhone}{c.ageBracket === "UNDER_13" && (c.parentVerifiedAt ? " · verified by phone" : " · not yet verified")}</> : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {u.parentLinks.length > 0 && (
        <p>Linked parents: {u.parentLinks.map((l, i) => <span key={l.id}>{i > 0 && ", "}<Link href={`/admin/users/${l.parent.id}`}>{l.parent.email}</Link></span>)}</p>
      )}
      {u.childLinks.length > 0 && (
        <>
          <h2>Linked students</h2>
          <ul>{u.childLinks.map((l) => <li key={l.id}><Link href={`/admin/users/${l.student.id}`}>{l.student.email}</Link>{l.label && <span className="muted"> ({l.label})</span>}</li>)}</ul>
        </>
      )}

      {u.role === "STUDENT" && (
        <>
          <h2>Progress</h2>
          <StudentReport studentId={u.id} recordingHref={(rid) => `/admin/recordings/${rid}/view`} />
        </>
      )}

      {u.tutorProfile && (
        <>
          <h2>Tutor: {u.tutorProfile.displayName}</h2>
          <p className="small muted">
            Status {u.tutorProfile.status.toLowerCase()} · Matching rating ★ {u.tutorProfile.aggregateRating.toFixed(2)} ·
            {" "}{u.tutorProfile.phone ? `Phone ${u.tutorProfile.phone}${u.tutorProfile.smsOptIn ? " (texts on)" : ""}` : "No phone"} ·
            {" "}<Link href="/admin/tutors">Approve, suspend, or assess on the Tutors page</Link>
          </p>
          <TutorStats tutorId={u.tutorProfile.id} showLive />
        </>
      )}
    </>
  );
}
