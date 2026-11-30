import { redirect } from "next/navigation";
import { requireUser } from "@/lib/session";
import { signOut } from "@/lib/auth";
import { deleteUserData } from "@/lib/account";
import { latestConsent } from "@/lib/consent";
import { db } from "@/lib/db";
import { createLinkCode, LINK_CODE_DAYS } from "@/lib/parents";
import { revalidatePath } from "next/cache";

export const dynamic = "force-dynamic";

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const user = await requireUser("/account");
  const { error } = await searchParams;
  const consent = await latestConsent(user.id);
  const isStudent = user.role === "STUDENT";
  const [parents, activeCode] = isStudent
    ? await Promise.all([
        db.parentLink.findMany({ where: { studentId: user.id }, include: { parent: { select: { email: true } } } }),
        db.parentLinkCode.findFirst({ where: { studentId: user.id, usedAt: null, expiresAt: { gt: new Date() } }, orderBy: { createdAt: "desc" } }),
      ])
    : [[], null];

  async function newCode() {
    "use server";
    const u = await requireUser("/account");
    if (u.role === "STUDENT") await createLinkCode(u.id);
    revalidatePath("/account");
  }

  async function removeParent(fd: FormData) {
    "use server";
    const u = await requireUser("/account");
    await db.parentLink.deleteMany({ where: { id: String(fd.get("linkId")), studentId: u.id } });
    revalidatePath("/account");
  }

  async function deleteAccount(fd: FormData) {
    "use server";
    const u = await requireUser("/account");
    if (fd.get("confirm") !== "DELETE") redirect("/account?error=" + encodeURIComponent('Type DELETE to confirm.'));
    try {
      await deleteUserData(u.id);
    } catch (e) {
      redirect("/account?error=" + encodeURIComponent((e as Error).message));
    }
    await signOut({ redirectTo: "/" });
  }

  return (
    <>
      <h1>Account</h1>
      <div className="card">
        <p><strong>Email:</strong> {user.email}</p>
        {consent && (
          <p className="small muted">
            Accepted terms version {consent.termsVersion} on {consent.createdAt.toISOString().slice(0, 10)}.
            {consent.parentName && <> Parent/guardian on file: {consent.parentName}.</>}
          </p>
        )}
        <p className="small muted">That&apos;s everything personal we store about you.</p>
      </div>

      {isStudent && (
        <>
          <h2>Parent or guardian access</h2>
          <div className="card">
            <p>
              A linked parent or guardian can see your class progress, how much time you spend practicing and in
              sessions, and your session recordings. They can&apos;t change anything or book for you.
            </p>
            {parents.length > 0 && (
              <table><tbody>
                {parents.map((p) => (
                  <tr key={p.id}>
                    <td>{p.parent.email}</td>
                    <td><form action={removeParent}><input type="hidden" name="linkId" value={p.id} /><button className="small">Remove access</button></form></td>
                  </tr>
                ))}
              </tbody></table>
            )}
            {activeCode ? (
              <p>
                Give this code to your parent or guardian. They enter it on their Curie Tutoring account. It works once
                and expires on {activeCode.expiresAt.toISOString().slice(0, 10)}:
                <br /><strong style={{ fontSize: "1.6rem", letterSpacing: "0.15em" }}>{activeCode.code.slice(0, 4)}-{activeCode.code.slice(4)}</strong>
              </p>
            ) : null}
            <form action={newCode}><button>{activeCode ? "Make a new code" : "Get a code for my parent or guardian"}</button></form>
            <p className="small muted">Codes expire after {LINK_CODE_DAYS} days.</p>
          </div>
        </>
      )}

      <h2>Delete my account</h2>
      <div className="card">
        <p>
          This permanently deletes your email, sign-in link, assessment and practice history, and any parent contact
          details. Booking and payment records stay for accounting but will no longer be linked to you. Session
          recordings are deleted on their normal schedule.
        </p>
        {error && <p className="feedback bad">{error}</p>}
        <form action={deleteAccount} className="row">
          <input name="confirm" placeholder="Type DELETE to confirm" aria-label="Type DELETE to confirm" />
          <button>Delete my account</button>
        </form>
      </div>
    </>
  );
}
