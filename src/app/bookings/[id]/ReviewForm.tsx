"use client";
import { useState } from "react";

export function ReviewForm({ bookingId, initial }: { bookingId: string; initial?: { rating: number; comment: string } }) {
  const [rating, setRating] = useState(initial?.rating ?? 0);
  const [comment, setComment] = useState(initial?.comment ?? "");
  const [status, setStatus] = useState("");
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        const r = await fetch(`/api/bookings/${bookingId}/review`, {
          method: "POST",
          body: JSON.stringify({ rating, comment: comment || undefined }),
        });
        setStatus(r.ok ? "Thanks for your feedback!" : (await r.json()).error);
      }}
    >
      <div className="row" role="radiogroup" aria-label="Rating">
        {[1, 2, 3, 4, 5].map((n) => (
          <button type="button" key={n} className={rating >= n ? "primary" : ""} aria-label={`${n} stars`} onClick={() => setRating(n)}>★</button>
        ))}
      </div>
      <label htmlFor="comment">Comments (optional — please don&apos;t include personal info)</label>
      <textarea id="comment" rows={3} style={{ width: "100%" }} value={comment} onChange={(e) => setComment(e.target.value)} />
      <div style={{ marginTop: 10 }}><button className="primary" disabled={!rating}>Submit review</button></div>
      {status && <p className="small">{status}</p>}
    </form>
  );
}
