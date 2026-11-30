/**
 * Business and policy constants used by the legal pages and the code that
 * enforces them. Changing TERMS_VERSION forces everyone to re-accept on their
 * next visit.
 */
export const BUSINESS_NAME = "Curie Tutoring";
export const LEGAL_ENTITY = process.env.NEXT_PUBLIC_LEGAL_ENTITY ?? "Curie Tutoring";
export const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "support@example.com";
export const MAILING_ADDRESS = process.env.NEXT_PUBLIC_MAILING_ADDRESS ?? "[mailing address]";
export const GOVERNING_STATE = "New York";

export const TERMS_VERSION = "2026-12-15";
export const EFFECTIVE_DATE = "December 15, 2026";

export const CANCELLATION_WINDOW_HOURS = 24;
export const RECORDING_RETENTION_DAYS = Number(process.env.RECORDING_RETENTION_DAYS ?? 30);
export const RECORDING_ENABLED = process.env.RECORDING_ENABLED === "true";
