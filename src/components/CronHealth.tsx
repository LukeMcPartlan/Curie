import { db } from "@/lib/db";
import { EXPECTED_INTERVAL_MIN, jobHealth } from "@/lib/cron-log";
import { LocalTime } from "./LocalTime";

const TEXT = {
  healthy: { cls: "good", label: "Working", note: "The 5-minute timer is running." },
  late: { cls: "warn", label: "Late", note: "No run in the last 10 minutes. Check the job on cron-job.org." },
  failing: { cls: "bad", label: "Failing", note: "The last run hit an error (shown below)." },
  never: { cls: "warn", label: "Not running yet", note: "No runs recorded. Set up the 5-minute job on cron-job.org (see DEPLOY.md)." },
} as const;

/** Admin panel: is the external 5-minute timer actually calling the site? */
export async function CronHealth() {
  const now = new Date();
  const [recent, last15, lastHour] = await Promise.all([
    db.cronRun.findMany({ where: { job: "reminders" }, orderBy: { startedAt: "desc" }, take: 12 }),
    db.cronRun.count({ where: { job: "reminders", startedAt: { gte: new Date(now.getTime() - 15 * 60_000) } } }),
    db.cronRun.count({ where: { job: "reminders", startedAt: { gte: new Date(now.getTime() - 60 * 60_000) } } }),
  ]);
  const h = TEXT[jobHealth(recent, now)];

  return (
    <div className="card">
      <div className="row">
        <strong style={{ marginRight: "auto" }}>Scheduled job (reminders &amp; session clean-up)</strong>
        <span className={`badge ${h.cls}`}>{h.label}</span>
      </div>
      <p className="small muted" style={{ margin: "4px 0 10px" }}>{h.note}</p>
      <div className="stat-row">
        <div className="card">
          <strong>{recent[0] ? <LocalTime iso={recent[0].startedAt.toISOString()} style="short" /> : "—"}</strong>
          <span className="small muted">last run</span>
        </div>
        <div className="card"><strong>{last15} <span className="small muted">/ 3</span></strong><span className="small muted">runs in last 15 min</span></div>
        <div className="card"><strong>{lastHour} <span className="small muted">/ 12</span></strong><span className="small muted">runs in last hour</span></div>
      </div>
      {recent.length > 0 && (
        <details className="small" style={{ marginTop: 10 }}>
          <summary>Last {recent.length} runs</summary>
          <table style={{ marginTop: 6 }}>
            <tbody>
              {recent.map((r) => {
                const s = r.summary as { reminders?: { sent: number }; sessions?: { finalized: number; recordingsPurged: number } } | null;
                return (
                  <tr key={r.id}>
                    <td><LocalTime iso={r.startedAt.toISOString()} style="short" /></td>
                    <td>{r.ok ? <span className="badge good">OK</span> : <span className="badge bad">Error</span>}</td>
                    <td className="muted">
                      {r.ok && s
                        ? `${s.reminders?.sent ?? 0} reminders sent · ${s.sessions?.finalized ?? 0} sessions settled`
                        : r.error ?? (r.finishedAt ? "" : "still running or timed out")}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </details>
      )}
      <p className="small muted" style={{ margin: "8px 0 0" }}>Expected: one run every {EXPECTED_INTERVAL_MIN} minutes.</p>
    </div>
  );
}
