/**
 * Test mode, for a hosted test site before launch.
 *
 * TEST_MODE=true together with TEST_LOGIN_CODE (8+ characters) enables, even in production:
 *   - email login protected by the access code, so you can act as admin, tutor, and students
 *     without real Google/Microsoft/Apple accounts
 *   - simulated payments when Stripe isn't configured
 *   - a "test site" banner and search-engine noindex
 *
 * Remove TEST_MODE before real launch.
 *
 * Local development keeps the simpler DEV_LOGIN / DEV_SKIP_PAYMENT flags (no code needed),
 * which never work in production.
 */
const isProd = process.env.NODE_ENV === "production";

export const TEST_MODE = process.env.TEST_MODE === "true";
export const TEST_LOGIN_CODE = process.env.TEST_LOGIN_CODE ?? "";

const devLogin = process.env.DEV_LOGIN === "true" && !isProd;
const testLogin = TEST_MODE && TEST_LOGIN_CODE.length >= 8;

export const emailLoginEnabled = devLogin || testLogin;
/** An access code is required whenever one is configured (always the case on a hosted test site). */
export const loginCodeRequired = testLogin;

export function loginCodeMatches(code: string) {
  if (!loginCodeRequired) return true;
  if (code.length !== TEST_LOGIN_CODE.length) return false;
  let diff = 0;
  for (let i = 0; i < code.length; i++) diff |= code.charCodeAt(i) ^ TEST_LOGIN_CODE.charCodeAt(i);
  return diff === 0;
}

export const simulatePayments =
  (process.env.DEV_SKIP_PAYMENT === "true" && !isProd) || (TEST_MODE && !process.env.STRIPE_SECRET_KEY);
