/** Pure consent rules (see src/lib/consent.ts for the database side). */
import { TERMS_VERSION } from "./legal";

export type AgeBracket = "ADULT" | "TEEN" | "UNDER_13";

export interface ConsentInput {
  ageBracket: AgeBracket;
  acceptedTerms: boolean;
  recordingConsent: boolean;
  parentAttested: boolean;
  parentName?: string;
  parentPhone?: string;
}

/** US-style phone numbers: 10 digits, or 11 starting with 1. Returns E.164 or null. */
export function normalizePhone(raw: string): string | null {
  const d = raw.replace(/\D/g, "");
  if (d.length === 10) return `+1${d}`;
  if (d.length === 11 && d.startsWith("1")) return `+${d}`;
  return null;
}

export function validateConsent(c: ConsentInput): string[] {
  const errors: string[] = [];
  if (!c.acceptedTerms) errors.push("You must agree to the Terms of Service, Privacy Policy, and Refund Policy.");
  if (!c.recordingConsent) errors.push("You must acknowledge that sessions may be recorded for safety.");
  if (c.ageBracket !== "ADULT") {
    if (!c.parentAttested) errors.push("Students under 18 need a parent or guardian's consent.");
    if (!c.parentName || c.parentName.trim().length < 2) errors.push("Enter your parent or guardian's full name.");
    if (!c.parentPhone || !normalizePhone(c.parentPhone)) errors.push("Enter a valid 10-digit phone number for your parent or guardian.");
  }
  return errors;
}

export type ConsentState =
  | { state: "NEEDS_CONSENT" } // never accepted, or terms changed since
  | { state: "AWAITING_PARENT_VERIFICATION" } // under 13: an admin must confirm with the parent
  | { state: "OK"; ageBracket: AgeBracket };

export function consentState(
  latest: { termsVersion: string; ageBracket: AgeBracket; parentVerifiedAt: Date | null } | null,
  currentVersion = TERMS_VERSION,
): ConsentState {
  if (!latest || latest.termsVersion !== currentVersion) return { state: "NEEDS_CONSENT" };
  if (latest.ageBracket === "UNDER_13" && !latest.parentVerifiedAt) return { state: "AWAITING_PARENT_VERIFICATION" };
  return { state: "OK", ageBracket: latest.ageBracket };
}
