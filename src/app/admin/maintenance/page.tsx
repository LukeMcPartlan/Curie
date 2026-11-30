import { currentUser } from "@/lib/session";
import { CronHealth } from "@/components/CronHealth";
import { TestEmailForm } from "@/components/TestEmailForm";
import { emailConfigured, smsConfigured } from "@/lib/notify";
import { livekitConfigured } from "@/lib/livekit";
import { recordingConfigured } from "@/lib/recording";
import { enabledProviders } from "@/lib/auth";
import { TEST_MODE } from "@/lib/test-mode";

export const dynamic = "force-dynamic";

export default async function Maintenance() {
  const admin = (await currentUser())!;
  const services: { name: string; on: boolean; detail: string }[] = [
    { name: "Scheduled job password (CRON_SECRET)", on: Boolean(process.env.CRON_SECRET), detail: "Lets cron-job.org run reminders and session clean-up" },
    { name: "Email (Resend)", on: emailConfigured, detail: "Tutor reminder emails" },
    { name: "Text messages (Twilio)", on: smsConfigured, detail: "Tutor reminder texts, 1 hour and 15 minutes before" },
    { name: "Payments (Stripe)", on: Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_WEBHOOK_SECRET), detail: TEST_MODE ? "Off: payments are simulated in test mode" : "Session fees and refunds" },
    { name: "Video sessions (LiveKit)", on: livekitConfigured, detail: "Video, audio, screen share, and chat" },
    { name: "Session recording", on: recordingConfigured, detail: "Needs LiveKit plus a storage bucket and RECORDING_ENABLED=true" },
    {
      name: "Sign-in",
      on: enabledProviders.some((p) => p.id !== "dev"),
      detail: enabledProviders.map((p) => p.name).join(", ") || "No providers configured",
    },
  ];

  return (
    <>
      <h1>Website maintenance</h1>
      <p className="small muted">Checks for the behind-the-scenes services the site depends on.</p>

      <CronHealth />
      <TestEmailForm defaultTo={admin.email} configured={emailConfigured} from={process.env.EMAIL_FROM ?? ""} />

      <h2>Connected services</h2>
      <div style={{ overflowX: "auto" }}>
        <table>
          <tbody>
            {services.map((s) => (
              <tr key={s.name}>
                <td><strong>{s.name}</strong><div className="small muted">{s.detail}</div></td>
                <td style={{ textAlign: "right" }}><span className={`badge ${s.on ? "good" : "warn"}`}>{s.on ? "Connected" : "Not set up"}</span></td>
              </tr>
            ))}
            <tr>
              <td><strong>Test mode</strong><div className="small muted">Access-code login, simulated payments, and a “Test site” banner</div></td>
              <td style={{ textAlign: "right" }}><span className={`badge ${TEST_MODE ? "warn" : "good"}`}>{TEST_MODE ? "On" : "Off"}</span></td>
            </tr>
          </tbody>
        </table>
      </div>
      <p className="small muted">Setup steps for each service are in DEPLOY.md in the GitHub repository.</p>
    </>
  );
}
