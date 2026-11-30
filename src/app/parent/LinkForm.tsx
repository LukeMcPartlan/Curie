"use client";
import { useActionState } from "react";
import { linkStudent } from "./actions";

export function LinkForm() {
  const [state, action, pending] = useActionState(linkStudent, {} as { error?: string; ok?: string });
  return (
    <form action={action} className="card">
      <p style={{ marginTop: 0 }}>
        Ask your student to open <strong>Account</strong> on their Curie Tutoring login and tap{" "}
        <em>Get a code for my parent or guardian</em>. Then enter the code here.
      </p>
      <div className="row">
        <input name="code" required placeholder="ABCD-2345" aria-label="Link code" style={{ textTransform: "uppercase", width: 140 }} />
        <input name="label" placeholder="Their name or a nickname (only you see this)" aria-label="Nickname" style={{ flex: 1, minWidth: 200 }} />
        <button className="primary" disabled={pending}>Link student</button>
      </div>
      {state.error && <p className="feedback bad small">{state.error}</p>}
      {state.ok && <p className="feedback good small">{state.ok}</p>}
    </form>
  );
}
