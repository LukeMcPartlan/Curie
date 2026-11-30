"use server";
import { requireRole } from "@/lib/session";
import { sendEmail } from "@/lib/notify";
import { BUSINESS_NAME } from "@/lib/legal";

export interface TestEmailResult { status?: "SENT" | "SKIPPED" | "FAILED"; error?: string }

export async function sendTestEmail(_: TestEmailResult, fd: FormData): Promise<TestEmailResult> {
  await requireRole("ADMIN");
  const to = String(fd.get("to") ?? "").trim();
  if (!to.includes("@")) return { status: "FAILED", error: "Enter an email address." };
  const r = await sendEmail(
    to,
    `${BUSINESS_NAME} test email`,
    `This is a test from your ${BUSINESS_NAME} site. If you can read this, tutor email reminders will work.`,
  );
  let error = r.error;
  // Resend's most common setup error, explained in plain words
  if (r.status === "FAILED" && /only send testing emails to your own email|verify a domain/i.test(r.error ?? ""))
    error = "Resend will only send to the email you signed up with until you verify a domain. Send the test to that address, or verify your domain in Resend.";
  else if (r.status === "FAILED" && /401|403|api key/i.test(r.error ?? ""))
    error = "Resend rejected the API key. Re-copy RESEND_API_KEY into Vercel and redeploy.";
  return { status: r.status, error };
}
