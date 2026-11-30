/**
 * Email (Resend) and SMS (Twilio) delivery. Both are plain HTTPS calls, so no
 * SDKs are needed. When a provider isn't configured, messages are logged to the
 * server console instead and recorded as SKIPPED, so everything else works.
 */
import { BUSINESS_NAME } from "./legal";

export type SendResult = { status: "SENT" | "SKIPPED" | "FAILED"; error?: string };

const RESEND_KEY = process.env.RESEND_API_KEY;
const EMAIL_FROM = process.env.EMAIL_FROM ?? `${BUSINESS_NAME} <reminders@example.com>`;
const TWILIO_SID = process.env.TWILIO_ACCOUNT_SID;
const TWILIO_TOKEN = process.env.TWILIO_AUTH_TOKEN;
const TWILIO_FROM = process.env.TWILIO_FROM_NUMBER; // or a Messaging Service SID starting with "MG"

export const emailConfigured = Boolean(RESEND_KEY);
export const smsConfigured = Boolean(TWILIO_SID && TWILIO_TOKEN && TWILIO_FROM);

export async function sendEmail(to: string, subject: string, text: string): Promise<SendResult> {
  if (!RESEND_KEY) {
    console.log(`[email not configured] to=${to} subject=${subject}\n${text}`);
    return { status: "SKIPPED", error: "Email provider not configured" };
  }
  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${RESEND_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: EMAIL_FROM, to: [to], subject, text }),
    });
    if (!r.ok) return { status: "FAILED", error: `Resend ${r.status}: ${(await r.text()).slice(0, 300)}` };
    return { status: "SENT" };
  } catch (e) {
    return { status: "FAILED", error: (e as Error).message };
  }
}

export async function sendSms(to: string, body: string): Promise<SendResult> {
  if (!smsConfigured) {
    console.log(`[sms not configured] to=${to}\n${body}`);
    return { status: "SKIPPED", error: "SMS provider not configured" };
  }
  try {
    const params = new URLSearchParams({ To: to, Body: body });
    if (TWILIO_FROM!.startsWith("MG")) params.set("MessagingServiceSid", TWILIO_FROM!);
    else params.set("From", TWILIO_FROM!);
    const r = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${TWILIO_SID}/Messages.json`, {
      method: "POST",
      headers: {
        Authorization: "Basic " + Buffer.from(`${TWILIO_SID}:${TWILIO_TOKEN}`).toString("base64"),
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: params,
    });
    if (!r.ok) return { status: "FAILED", error: `Twilio ${r.status}: ${(await r.text()).slice(0, 300)}` };
    return { status: "SENT" };
  } catch (e) {
    return { status: "FAILED", error: (e as Error).message };
  }
}
