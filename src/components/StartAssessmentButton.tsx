"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function StartAssessmentButton({ courseSlug, label }: { courseSlug: string; label: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  return (
    <>
      <button
        className="primary"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          const r = await fetch("/api/assessments", { method: "POST", body: JSON.stringify({ courseSlug }) });
          const d = await r.json();
          if (r.ok) router.push(`/assess/${d.assessmentId}`);
          else { setErr(d.error); setBusy(false); }
        }}
      >
        {label}
      </button>
      {err && <p className="feedback bad">{err}</p>}
    </>
  );
}
