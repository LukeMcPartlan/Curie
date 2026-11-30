import { redirect } from "next/navigation";
import { db } from "./db";
import { consentState, type ConsentState } from "./consent-rules";
import { currentUser, requireUser } from "./session";

export async function latestConsent(userId: string, tutor = false) {
  return db.consentRecord.findFirst({
    where: { userId, isTutorAgreement: tutor },
    orderBy: { createdAt: "desc" },
  });
}

export async function studentConsentState(userId: string): Promise<ConsentState> {
  return consentState(await latestConsent(userId));
}

/**
 * Page guard for student features: signed in, accepted the current terms,
 * and (if under 13) parent consent verified. Tutors and admins pass through —
 * they accept the tutor agreement when they apply.
 */
export async function requireOnboarded(callbackUrl: string) {
  const user = await requireUser(callbackUrl);
  if (user.role !== "STUDENT" && user.role !== "PARENT") return user;
  const s = await studentConsentState(user.id);
  if (s.state !== "OK") redirect(`/welcome?callbackUrl=${encodeURIComponent(callbackUrl)}`);
  return user;
}

/** API guard: returns { user } or { error, status }. */
export async function apiOnboardedUser() {
  const user = await currentUser();
  if (!user) return { error: "Please sign in.", status: 401 as const };
  if (user.role === "STUDENT" && (await studentConsentState(user.id)).state !== "OK")
    return { error: "Please finish setting up your account first.", status: 403 as const };
  return { user };
}
