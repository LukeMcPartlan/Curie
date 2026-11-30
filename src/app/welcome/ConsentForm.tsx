"use client";
import Link from "next/link";
import { useActionState, useState } from "react";
import { saveConsent, type ConsentFormState } from "./actions";

export function ConsentForm({ callbackUrl, retentionDays, isUpdate, defaultAccountType = "" }: { callbackUrl: string; retentionDays: number; isUpdate: boolean; defaultAccountType?: string }) {
  const [state, action, pending] = useActionState<ConsentFormState, FormData>(saveConsent, { errors: [] });
  const [age, setAge] = useState("");
  const [accountType, setAccountType] = useState(defaultAccountType);
  const isParent = accountType === "PARENT";
  // Controlled fields so values survive a server-side validation error.
  const [f, setF] = useState({ parentAttested: false, parentName: "", parentPhone: "", acceptedTerms: false, recordingConsent: false });
  const check = (k: keyof typeof f) => ({ checked: f[k] as boolean, onChange: (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.checked }) });
  const text = (k: keyof typeof f) => ({ value: f[k] as string, onChange: (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value }) });
  const minor = age === "TEEN" || age === "UNDER_13";

  return (
    <form action={action} className="card">
      <input type="hidden" name="callbackUrl" value={callbackUrl} />
      {isUpdate && <p className="feedback bad">Our policies have changed. Please review and accept them to continue.</p>}

      <fieldset style={{ border: 0, padding: 0, margin: "0 0 14px" }}>
        <legend><strong>Who is this account for?</strong></legend>
        <label className="check">
          <input type="radio" name="accountType" value="STUDENT" required checked={accountType === "STUDENT"} onChange={() => setAccountType("STUDENT")} />
          <span>I&apos;m a <strong>student</strong></span>
        </label>
        <label className="check">
          <input type="radio" name="accountType" value="PARENT" required checked={isParent} onChange={() => setAccountType("PARENT")} />
          <span>I&apos;m a <strong>parent or guardian</strong>. I want to follow my student&apos;s progress.</span>
        </label>
      </fieldset>

      {isParent && (
        <label className="check">
          <input type="checkbox" name="parentSelfAttest" required />
          <span>I am 18 or older, and I am the parent or legal guardian of any student I link to this account.</span>
        </label>
      )}

      {accountType === "STUDENT" && (<>
      <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
        <legend><strong>How old are you?</strong></legend>
        {[
          ["ADULT", "I am 18 or older"],
          ["TEEN", "I am 13 to 17 years old"],
          ["UNDER_13", "I am under 13"],
        ].map(([v, label]) => (
          <label key={v} className="check">
            <input type="radio" name="ageBracket" value={v} required checked={age === v} onChange={() => setAge(v)} /> {label}
          </label>
        ))}
      </fieldset>

      {minor && (
        <div className="card" style={{ marginTop: 12 }}>
          <strong>Parent or guardian consent</strong>
          <p className="small muted">
            Students under 18 need a parent or guardian&apos;s permission. We only use this contact to confirm
            consent and to reach them about safety or account issues. It is never shown to tutors.
          </p>
          {age === "UNDER_13" && (
            <p className="feedback bad small">
              Because you are under 13, we will call your parent or guardian to confirm their consent before you
              can start. Federal law (COPPA) requires this.
            </p>
          )}
          <label className="check">
            <input type="checkbox" name="parentAttested" required {...check("parentAttested")} />
            My parent or guardian has read the Terms of Service, Privacy Policy, and Refund Policy, and agrees to let me
            use Curie Tutoring, including recorded tutoring sessions.
          </label>
          <label htmlFor="parentName">Parent or guardian&apos;s full name</label>
          <input id="parentName" name="parentName" required autoComplete="off" style={{ width: "100%" }} {...text("parentName")} />
          <label htmlFor="parentPhone">Parent or guardian&apos;s phone number</label>
          <input id="parentPhone" name="parentPhone" type="tel" required placeholder="(555) 555-5555" autoComplete="off" {...text("parentPhone")} />
        </div>
      )}
      </>)}

      <hr style={{ border: 0, borderTop: "1px solid var(--border)", margin: "16px 0" }} />
      <label className="check">
        <input type="checkbox" name="acceptedTerms" required {...check("acceptedTerms")} />
        <span>
          I have read and agree to the <Link href="/terms" target="_blank">Terms of Service</Link>,{" "}
          <Link href="/privacy" target="_blank">Privacy Policy</Link>, and{" "}
          <Link href="/refunds" target="_blank">Cancellation &amp; Refund Policy</Link>.
        </span>
      </label>
      <label className="check">
        <input type="checkbox" name="recordingConsent" required {...check("recordingConsent")} />
        <span>
          I understand and agree that tutoring sessions may be recorded (video, audio, screen sharing, and chat) for
          student safety, quality, and dispute resolution. Recordings are kept for {retentionDays} days unless needed
          to investigate a concern. <Link href="/privacy#recordings" target="_blank">Learn more</Link>
        </span>
      </label>

      {state.errors.length > 0 && (
        <ul className="feedback bad">{state.errors.map((e) => <li key={e}>{e}</li>)}</ul>
      )}
      <button className="primary" disabled={pending} style={{ marginTop: 12 }}>Continue</button>
    </form>
  );
}
