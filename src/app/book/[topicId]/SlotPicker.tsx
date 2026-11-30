"use client";
import { useEffect, useMemo, useState } from "react";

export function SlotPicker({ topicId, cancelHours, contextQuestionId }: { topicId: string; cancelHours: number; contextQuestionId?: string }) {
  const [slots, setSlots] = useState<string[] | null>(null);
  const [chosen, setChosen] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`/api/topics/${topicId}/slots`).then((r) => r.json()).then((d) => setSlots(d.slots ?? []));
  }, [topicId]);

  const byDay = useMemo(() => {
    const m = new Map<string, string[]>();
    for (const s of slots ?? []) {
      const day = new Date(s).toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" });
      m.set(day, [...(m.get(day) ?? []), s]);
    }
    return [...m.entries()];
  }, [slots]);

  if (!slots) return <p className="muted">Loading open times…</p>;
  if (!slots.length)
    return <p className="card">No tutors are available for this topic in the next three weeks. Please check back soon.</p>;

  return (
    <>
      <p className="small muted">Times shown in your timezone ({Intl.DateTimeFormat().resolvedOptions().timeZone}).</p>
      {byDay.map(([day, times]) => (
        <div key={day} className="card">
          <strong>{day}</strong>
          <div className="slots" style={{ marginTop: 8 }}>
            {times.map((t) => (
              <button key={t} className={chosen === t ? "primary" : ""} onClick={() => setChosen(t)}>
                {new Date(t).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}
              </button>
            ))}
          </div>
        </div>
      ))}
      {error && <p className="feedback bad">{error}</p>}
      <div className="card" style={{ position: "sticky", bottom: 8 }}>
        <label className="check small">
          <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
          <span>
            I agree to the <a href="/refunds" target="_blank">Cancellation &amp; Refund Policy</a>: full refund if I
            cancel at least {cancelHours} hours before the session or if my tutor misses it; no refund if I cancel
            later or miss the session. I understand the session may be recorded for safety.
          </span>
        </label>
        <div className="row">
        <span>{chosen ? new Date(chosen).toLocaleString(undefined, { dateStyle: "full", timeStyle: "short" }) : "Pick a time above"}</span>
        <button
          className="primary"
          disabled={!chosen || !agreed || busy}
          onClick={async () => {
            setBusy(true); setError("");
            const r = await fetch("/api/bookings", { method: "POST", body: JSON.stringify({ topicId, startsAt: chosen, acceptRefundPolicy: agreed, contextQuestionId }) });
            const d = await r.json();
            if (r.ok) window.location.href = d.redirectUrl;
            else { setError(d.error); setBusy(false); fetch(`/api/topics/${topicId}/slots`).then((r) => r.json()).then((d) => setSlots(d.slots)); }
          }}
        >
          Continue to payment
        </button>
        </div>
      </div>
    </>
  );
}
