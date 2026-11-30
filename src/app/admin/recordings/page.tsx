import Link from "next/link";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/session";
import { recordingConfigured } from "@/lib/recording";
import { RECORDING_RETENTION_DAYS } from "@/lib/legal";
import { LocalTime } from "@/components/LocalTime";
import { holdRecording, removeRecording } from "../actions";

export const dynamic = "force-dynamic";

const mb = (b: bigint | null) => (b == null ? "—" : `${(Number(b) / 1_048_576).toFixed(1)} MB`);

export default async function RecordingsPage({ searchParams }: { searchParams: Promise<{ booking?: string }> }) {
  await requireRole("ADMIN");
  const { booking } = await searchParams;
  const [recs, log] = await Promise.all([
    db.recording.findMany({
      where: { status: { not: "DELETED" }, ...(booking ? { bookingId: booking } : {}) },
      include: { booking: { include: { tutor: true, topic: { include: { course: true } } } } },
      orderBy: { startedAt: "desc" },
      take: 100,
    }),
    db.recordingAccess.findMany({
      include: { user: { select: { email: true } }, recording: { select: { bookingId: true } } },
      orderBy: { createdAt: "desc" },
      take: 25,
    }),
  ]);

  return (
    <>
      <div className="small"><Link href="/admin">← Admin</Link></div>
      <h1>Session recordings</h1>
      {!recordingConfigured && (
        <p className="feedback bad">
          Recording is not active. Set RECORDING_ENABLED=true and the RECORDING_S3_* and LiveKit variables (see README).
        </p>
      )}
      <p className="small muted">
        Recordings are deleted automatically {RECORDING_RETENTION_DAYS} days after the session unless placed on hold.
        Every view, hold, and deletion is logged below.
      </p>

      <table>
        <thead><tr><th>Session</th><th>Status</th><th>Length</th><th>Delete after</th><th></th></tr></thead>
        <tbody>
          {recs.map((r) => (
            <tr key={r.id}>
              <td>
                <LocalTime iso={r.booking.startsAt.toISOString()} style="short" /><br />
                <span className="small muted">{r.booking.tutor.displayName} · {r.booking.topic.course.name}: {r.booking.topic.name}</span>
              </td>
              <td>
                <span className={`badge ${r.status === "COMPLETE" ? "good" : r.status === "FAILED" ? "bad" : "warn"}`}>{r.status}</span>
                {r.legalHold && <div><span className="badge bad">ON HOLD</span><div className="small muted">{r.holdReason}</div></div>}
              </td>
              <td className="small">{r.durationSec ? `${Math.round(r.durationSec / 60)} min` : "—"}<br />{mb(r.sizeBytes)}</td>
              <td className="small">{r.legalHold ? "Held" : r.retainUntil ? <LocalTime iso={r.retainUntil.toISOString()} style="short" /> : "—"}</td>
              <td>
                <div className="row">
                  {r.status === "COMPLETE" && <a className="btn" href={`/admin/recordings/${r.id}/view`} target="_blank" rel="noreferrer">View</a>}
                  <form action={holdRecording} className="row">
                    <input type="hidden" name="recordingId" value={r.id} />
                    <input type="hidden" name="hold" value={String(!r.legalHold)} />
                    {!r.legalHold && <input name="reason" placeholder="Reason for hold" required style={{ width: 150 }} />}
                    <button>{r.legalHold ? "Release hold" : "Hold"}</button>
                  </form>
                  {!r.legalHold && (
                    <form action={removeRecording}>
                      <input type="hidden" name="recordingId" value={r.id} />
                      <button>Delete now</button>
                    </form>
                  )}
                </div>
              </td>
            </tr>
          ))}
          {recs.length === 0 && <tr><td colSpan={5} className="muted">No recordings.</td></tr>}
        </tbody>
      </table>

      <h2>Access log</h2>
      <table>
        <tbody>
          {log.map((a) => (
            <tr key={a.id}>
              <td className="small"><LocalTime iso={a.createdAt.toISOString()} style="short" /></td>
              <td className="small">{a.user.email}</td>
              <td className="small">{a.action}</td>
              <td className="small muted">booking {a.recording.bookingId}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
