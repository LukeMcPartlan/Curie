"use client";
import "@livekit/components-styles";
import { LiveKitRoom, VideoConference } from "@livekit/components-react";
import { useEffect, useState } from "react";

/**
 * LiveKit's VideoConference gives us video, audio, screen sharing, and text
 * chat in one component. Chat is sent over the room's data channel and is not
 * stored by us.
 */
export function SessionRoom({ bookingId, recorded, retentionDays }: { bookingId: string; recorded: boolean; retentionDays: number }) {
  const [conn, setConn] = useState<{ token: string; serverUrl: string } | null>(null);
  const [error, setError] = useState("");
  const [left, setLeft] = useState(false);

  useEffect(() => {
    fetch(`/api/sessions/${bookingId}/token`).then(async (r) => {
      const d = await r.json();
      if (r.ok) setConn(d);
      else setError(d.error);
    });
  }, [bookingId]);

  if (error) return <p className="feedback bad">{error}</p>;
  if (left) return <div className="card"><p>You left the session.</p><a className="btn" href={`/bookings/${bookingId}`}>Back to booking</a></div>;
  if (!conn) return <p className="muted">Connecting…</p>;

  return (
    <>
    {recorded && (
      <div className="notice" role="status">
        ● This session is recorded for safety (video, audio, screen, and chat). Recordings are kept {retentionDays} days
        and are only viewable by Curie Tutoring administrators.
      </div>
    )}
    <div className="room" data-lk-theme="default">
      <LiveKitRoom
        token={conn.token}
        serverUrl={conn.serverUrl}
        connect
        video
        audio
        onDisconnected={() => setLeft(true)}
        style={{ height: "100%" }}
      >
        <VideoConference />
      </LiveKitRoom>
    </div>
    </>
  );
}
