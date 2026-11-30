"use client";
import { useActionState } from "react";
import { sendTestEmail, type TestEmailResult } from "@/app/admin/email-actions";

export function TestEmailForm({ defaultTo, configured, from }: { defaultTo: string; configured: boolean; from: string }) {
  const [state, action, pending] = useActionState<TestEmailResult, FormData>(sendTestEmail, {});
  return (
    <form action={action} className="card">
      <div className="row">
        <strong style={{ marginRight: "auto" }}>Email reminders</strong>
        <span className={`badge ${configured ? "good" : "warn"}`}>{configured ? "Connected" : "Not set up"}</span>
      </div>
      <p className="small muted" style={{ margin: "4px 0 10px" }}>
        {configured ? <>Sending from <code>{from}</code>.</> : "Add RESEND_API_KEY and EMAIL_FROM in Vercel, then redeploy (see DEPLOY.md)."}
      </p>
      <div className="row">
        <input name="to" type="email" required defaultValue={defaultTo} aria-label="Send test to" style={{ flex: 1, minWidth: 220 }} />
        <button disabled={pending}>{pending ? "Sending…" : "Send test email"}</button>
      </div>
      {state.status === "SENT" && <p className="feedback good small">Sent! Check that inbox (and its spam folder).</p>}
      {state.status && state.status !== "SENT" && <p className="feedback bad small">{state.status === "SKIPPED" ? "Email isn't set up yet, so nothing was sent." : state.error}</p>}
    </form>
  );
}
