import { redirect } from "next/navigation";
import { requireUser } from "@/lib/session";
import { signOut } from "@/lib/auth";
import { deleteUserData } from "@/lib/account";
import { latestConsent } from "@/lib/consent";

export const dynamic = "force-dynamic";

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const user = await requireUser("/account");
  const { error } = await searchParams;
  const consent = await latestConsent(user.id);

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
