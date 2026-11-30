/**
 * Time-on-task. The browser measures how long a question was on screen; we cap
 * each question at 5 minutes so a tab left open doesn't inflate the total.
 */
export const QUESTION_TIME_CAP_MS = 5 * 60_000;

export function capDuration(ms: unknown): number | null {
  const n = typeof ms === "number" ? ms : Number(ms);
  if (!Number.isFinite(n) || n <= 0) return null;
  return Math.min(Math.round(n), QUESTION_TIME_CAP_MS);
}

export function formatDuration(totalSeconds: number) {
  const s = Math.max(0, Math.round(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h > 0) return `${h} h ${m} min`;
  if (m > 0) return `${m} min`;
  return s > 0 ? "under 1 min" : "0 min";
}
