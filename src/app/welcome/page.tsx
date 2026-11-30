import { redirect } from "next/navigation";
import { requireUser } from "@/lib/session";
import { latestConsent } from "@/lib/consent";
import { consentState } from "@/lib/consent-rules";
import { CONTACT_EMAIL, RECORDING_RETENTION_DAYS } from "@/lib/legal";
import { ConsentForm } from "./ConsentForm";

export const dynamic = "force-dynamic";

export default async function Welcome({ searchParams }: { searchParams: Promise<{ callbackUrl?: string }> }) {
  const { callbackUrl = "/dashboard" } = await searchParams;
  const user = await requireUser("/welcome");
  const latest = await latestConsent(user.id);
  const s = consentState(latest);
  if (s.state === "OK" || (user.role !== "STUDENT" && user.role !== "PARENT")) redirect(callbackUrl.startsWith("/") ? callbackUrl : "/dashboard");

  if (s.state === "AWAITING_PARENT_VERIFICATION") {
    return (
      <div className="card">
        <h1>Almost there!</h1>
        <p>
          We&apos;re confirming consent with your parent or guardian ({latest?.parentName}). Once we&apos;ve spoken
          with them, your account will be ready. This usually takes 1–2 business days.
        </p>
        <p className="small muted">Questions? Have your parent email {CONTACT_EMAIL}.</p>
      </div>
    );
  }

  return (
    <>
      <h1>Welcome to Curie Tutoring</h1>
      <p className="muted">A few quick things before you start.</p>
      <ConsentForm callbackUrl={callbackUrl} retentionDays={RECORDING_RETENTION_DAYS} isUpdate={Boolean(latest)} defaultAccountType={user.role === "PARENT" || latest?.isParentAccount ? "PARENT" : latest ? "STUDENT" : ""} />
    </>
  );
}
