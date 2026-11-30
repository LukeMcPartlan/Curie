import { describe, expect, it } from "vitest";
import { cancelDecision, outcomeRefundCents } from "../src/lib/refunds";
import { consentState, normalizePhone, validateConsent } from "../src/lib/consent-rules";

const now = new Date("2026-12-01T12:00:00Z");
const booking = (hoursAhead: number, extra = {}) => ({
  status: "CONFIRMED", startsAt: new Date(now.getTime() + hoursAhead * 3_600_000), amountCents: 6000, refundedAt: null, ...extra,
});

describe("refund policy", () => {
  it("refunds students who cancel 24+ hours ahead", () => {
    expect(cancelDecision(booking(24), "STUDENT", now)).toMatchObject({ allowed: true, refundCents: 6000 });
    expect(cancelDecision(booking(72), "STUDENT", now)).toMatchObject({ allowed: true, refundCents: 6000 });
  });
  it("lets students cancel late but without a refund", () => {
    expect(cancelDecision(booking(23.9), "STUDENT", now)).toMatchObject({ allowed: true, refundCents: 0 });
  });
  it("always refunds tutor cancellations", () => {
    expect(cancelDecision(booking(1), "TUTOR", now)).toMatchObject({ allowed: true, refundCents: 6000 });
  });
  it("can't cancel a started or unconfirmed session", () => {
    expect(cancelDecision(booking(-0.5), "STUDENT", now).allowed).toBe(false);
    expect(cancelDecision(booking(48, { status: "PENDING_PAYMENT" }), "STUDENT", now).allowed).toBe(false);
  });
  it("never refunds twice", () => {
    expect(cancelDecision(booking(48, { refundedAt: now }), "STUDENT", now)).toMatchObject({ refundCents: 0 });
  });
  it("refunds tutor no-shows but not student no-shows", () => {
    expect(outcomeRefundCents(booking(-2), "TUTOR_NO_SHOW")).toBe(6000);
    expect(outcomeRefundCents(booking(-2), "STUDENT_NO_SHOW")).toBe(0);
    expect(outcomeRefundCents(booking(-2), "COMPLETED")).toBe(0);
  });
});

describe("consent", () => {
  const base = { ageBracket: "ADULT" as const, acceptedTerms: true, recordingConsent: true, parentAttested: false };
  it("adults need terms + recording acknowledgement", () => {
    expect(validateConsent(base)).toEqual([]);
    expect(validateConsent({ ...base, recordingConsent: false })).toHaveLength(1);
  });
  it("minors need parent consent, name and phone", () => {
    expect(validateConsent({ ...base, ageBracket: "TEEN" })).toHaveLength(3);
    expect(validateConsent({ ...base, ageBracket: "TEEN", parentAttested: true, parentName: "Ana Diaz", parentPhone: "(518) 555-0142" })).toEqual([]);
  });
  it("normalizes phone numbers", () => {
    expect(normalizePhone("518-555-0142")).toBe("+15185550142");
    expect(normalizePhone("1 (518) 555 0142")).toBe("+15185550142");
    expect(normalizePhone("555-0142")).toBeNull();
  });
  it("gates on terms version and under-13 verification", () => {
    expect(consentState(null).state).toBe("NEEDS_CONSENT");
    expect(consentState({ termsVersion: "old", ageBracket: "ADULT", parentVerifiedAt: null }, "new").state).toBe("NEEDS_CONSENT");
    expect(consentState({ termsVersion: "v", ageBracket: "UNDER_13", parentVerifiedAt: null }, "v").state).toBe("AWAITING_PARENT_VERIFICATION");
    expect(consentState({ termsVersion: "v", ageBracket: "UNDER_13", parentVerifiedAt: now }, "v").state).toBe("OK");
    expect(consentState({ termsVersion: "v", ageBracket: "TEEN", parentVerifiedAt: null }, "v").state).toBe("OK");
  });
});
