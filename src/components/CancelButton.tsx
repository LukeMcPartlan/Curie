"use client";
import { useState } from "react";

/** Cancel with an explicit confirmation that states the refund outcome. */
export function CancelButton({ bookingId, confirmText, label = "Cancel session" }: { bookingId: string; confirmText: string; label?: string }) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  return (
    <>
      <button
        disabled={busy}
        onClick={async () => {
          if (!window.confirm(confirmText)) return;
          setBusy(true);
          const r = await fetch(`/api/bookings/${bookingId}/cancel`, { method: "POST" });
          const d = await r.json();
          if (r.ok) window.location.reload();
          else { setMsg(d.error); setBusy(false); }
        }}
      >
        {label}
      </button>
      {msg && <p className="feedback bad small">{msg}</p>}
    </>
  );
}
