"use server";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { normalizePhone, validateConsent, type AgeBracket } from "@/lib/consent-rules";
import { TERMS_VERSION } from "@/lib/legal";

export interface ConsentFormState {
  errors: string[];
}

export async function saveConsent(_prev: ConsentFormState, fd: FormData): Promise<ConsentFormState> {
  const user = await requireUser("/welcome");
  const cb = String(fd.get("callbackUrl") ?? "/dashboard");
  const safeCb = cb.startsWith("/") && !cb.startsWith("//") ? cb : "/dashboard";

  // Parent / guardian account
  if (fd.get("accountType") === "PARENT") {
    const errors: string[] = [];
    if (fd.get("parentSelfAttest") !== "on") errors.push("Confirm you are 18 or older and the student's parent or legal guardian.");
    if (fd.get("acceptedTerms") !== "on") errors.push("You must agree to the Terms of Service, Privacy Policy, and Refund Policy.");
    if (fd.get("recordingConsent") !== "on") errors.push("You must acknowledge that sessions may be recorded for safety.");
    if (errors.length) return { errors };
    await db.consentRecord.create({
      data: {
        userId: user.id, termsVersion: TERMS_VERSION, ageBracket: "ADULT", acceptedTerms: true,
        recordingConsent: true, isParentAccount: true,
      },
    });
    if (user.role === "STUDENT") await db.user.update({ where: { id: user.id }, data: { role: "PARENT" } });
    redirect(safeCb === "/dashboard" ? "/parent" : safeCb);
  }

  const ageBracket = String(fd.get("ageBracket") ?? "") as AgeBracket;
  if (!["ADULT", "TEEN", "UNDER_13"].includes(ageBracket)) return { errors: ["Please choose your age group."] };

  const input = {
    ageBracket,
    acceptedTerms: fd.get("acceptedTerms") === "on",
    recordingConsent: fd.get("recordingConsent") === "on",
    parentAttested: fd.get("parentAttested") === "on",
    parentName: String(fd.get("parentName") ?? "").trim(),
    parentPhone: String(fd.get("parentPhone") ?? ""),
  };
  const errors = validateConsent(input);
  if (errors.length) return { errors };

  const minor = ageBracket !== "ADULT";
  await db.consentRecord.create({
    data: {
      userId: user.id,
      termsVersion: TERMS_VERSION,
      ageBracket,
      acceptedTerms: true,
      recordingConsent: true,
      parentAttested: minor,
      parentName: minor ? input.parentName : null,
      parentPhone: minor ? normalizePhone(input.parentPhone) : null,
    },
  });
  redirect(safeCb);
}
