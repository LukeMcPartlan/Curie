/**
 * Session recording infrastructure.
 *
 * How it works:
 *  1. When the first participant joins a session's LiveKit room, the LiveKit
 *     webhook calls startRecording(). LiveKit Egress records the whole room
 *     (all video, audio, and screen shares in a grid) to an MP4 and uploads it
 *     straight to our S3-compatible bucket. Media never passes through our app.
 *  2. LiveKit sends egress_* webhooks; handleEgressUpdate() tracks the status,
 *     file size and duration, and sets the retention deadline.
 *  3. purgeExpiredRecordings() (run by the cron) deletes recordings older than
 *     RECORDING_RETENTION_DAYS unless an admin placed a legal hold.
 *  4. Admins can view a recording through a short-lived signed URL. Every view,
 *     hold, and deletion is written to the RecordingAccess audit log.
 */
import { DeleteObjectCommand, GetObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { EgressClient, EgressInfo, EgressStatus, EncodedFileOutput, EncodedFileType, S3Upload } from "livekit-server-sdk";
import { db } from "./db";
import { RECORDING_ENABLED, RECORDING_RETENTION_DAYS } from "./legal";
import { LIVEKIT_URL } from "./livekit";

const s3cfg = {
  bucket: process.env.RECORDING_S3_BUCKET ?? "",
  region: process.env.RECORDING_S3_REGION ?? "us-east-1",
  endpoint: process.env.RECORDING_S3_ENDPOINT || undefined, // set for R2 / Backblaze / MinIO
  accessKey: process.env.RECORDING_S3_ACCESS_KEY ?? "",
  secret: process.env.RECORDING_S3_SECRET ?? "",
};

export const recordingConfigured = Boolean(
  RECORDING_ENABLED && LIVEKIT_URL && process.env.LIVEKIT_API_KEY && s3cfg.bucket && s3cfg.accessKey,
);

const s3 = recordingConfigured
  ? new S3Client({
      region: s3cfg.region,
      endpoint: s3cfg.endpoint,
      forcePathStyle: Boolean(s3cfg.endpoint),
      credentials: { accessKeyId: s3cfg.accessKey, secretAccessKey: s3cfg.secret },
    })
  : null;

const egress = recordingConfigured
  ? new EgressClient(LIVEKIT_URL.replace(/^wss?:/, "https:"), process.env.LIVEKIT_API_KEY, process.env.LIVEKIT_API_SECRET)
  : null;

const PENDING = "pending";

/** Start recording a session's room, unless a recording is already running. Safe to call repeatedly. */
export async function startRecording(bookingId: string) {
  if (!egress) return null;
  // Atomic claim so two simultaneous joins don't start two recordings.
  const claimed = await db.booking.updateMany({
    where: { id: bookingId, activeEgressId: null, status: "CONFIRMED" },
    data: { activeEgressId: PENDING },
  });
  if (claimed.count === 0) return null;

  const storageKey = `recordings/${bookingId}/${new Date().toISOString().replace(/[:.]/g, "-")}.mp4`;
  try {
    const info = await egress.startRoomCompositeEgress(
      bookingId,
      new EncodedFileOutput({
        fileType: EncodedFileType.MP4,
        filepath: storageKey,
        output: {
          case: "s3",
          value: new S3Upload({
            accessKey: s3cfg.accessKey,
            secret: s3cfg.secret,
            bucket: s3cfg.bucket,
            region: s3cfg.region,
            endpoint: s3cfg.endpoint ?? "",
            forcePathStyle: Boolean(s3cfg.endpoint),
          }),
        },
      }),
      { layout: "grid" },
    );
    await db.$transaction([
      db.recording.create({ data: { bookingId, egressId: info.egressId, storageKey } }),
      db.booking.update({ where: { id: bookingId }, data: { activeEgressId: info.egressId } }),
    ]);
    return info.egressId;
  } catch (e) {
    await db.booking.updateMany({ where: { id: bookingId, activeEgressId: PENDING }, data: { activeEgressId: null } });
    console.error("Failed to start recording", bookingId, e);
    return null;
  }
}

/** Handle LiveKit egress_started / egress_updated / egress_ended webhooks. */
export async function handleEgressUpdate(info: EgressInfo) {
  const rec = await db.recording.findUnique({ where: { egressId: info.egressId } });
  if (!rec) return;

  if (info.status === EgressStatus.EGRESS_ACTIVE) {
    await db.recording.update({ where: { id: rec.id }, data: { status: "ACTIVE" } });
    return;
  }
  const ended = [
    EgressStatus.EGRESS_COMPLETE,
    EgressStatus.EGRESS_FAILED,
    EgressStatus.EGRESS_ABORTED,
    EgressStatus.EGRESS_LIMIT_REACHED,
  ].includes(info.status);
  if (!ended) return;

  const file = info.fileResults[0];
  const failed = info.status === EgressStatus.EGRESS_FAILED || info.status === EgressStatus.EGRESS_ABORTED;
  await db.$transaction([
    db.recording.update({
      where: { id: rec.id },
      data: {
        status: failed ? "FAILED" : "COMPLETE",
        error: info.error || null,
        sizeBytes: file?.size ?? null,
        durationSec: file ? Number(file.duration / 1_000_000_000n) : null,
        endedAt: new Date(),
        retainUntil: new Date(Date.now() + RECORDING_RETENTION_DAYS * 86_400_000),
      },
    }),
    // Free the room so a later rejoin starts a new recording segment.
    db.booking.updateMany({ where: { id: rec.bookingId, activeEgressId: info.egressId }, data: { activeEgressId: null } }),
  ]);
}

/** Short-lived link to watch a recording (admins, or a linked parent). Every view is logged. */
export async function recordingViewUrl(recordingId: string, viewerUserId: string, action: "VIEW" | "PARENT_VIEW" = "VIEW") {
  if (!s3) throw new Error("Recording storage is not configured.");
  const rec = await db.recording.findUniqueOrThrow({ where: { id: recordingId } });
  if (rec.status !== "COMPLETE") throw new Error("Recording is not available.");
  await db.recordingAccess.create({ data: { recordingId, userId: viewerUserId, action } });
  return getSignedUrl(s3, new GetObjectCommand({ Bucket: s3cfg.bucket, Key: rec.storageKey }), { expiresIn: 15 * 60 });
}

export async function setLegalHold(recordingId: string, adminUserId: string, hold: boolean, reason?: string) {
  await db.$transaction([
    db.recording.update({ where: { id: recordingId }, data: { legalHold: hold, holdReason: hold ? reason ?? null : null } }),
    db.recordingAccess.create({ data: { recordingId, userId: adminUserId, action: hold ? "HOLD" : "RELEASE" } }),
  ]);
}

async function deleteObject(rec: { id: string; storageKey: string }) {
  if (s3) await s3.send(new DeleteObjectCommand({ Bucket: s3cfg.bucket, Key: rec.storageKey }));
  await db.recording.update({ where: { id: rec.id }, data: { status: "DELETED", deletedAt: new Date() } });
}

export async function deleteRecording(recordingId: string, adminUserId: string) {
  const rec = await db.recording.findUniqueOrThrow({ where: { id: recordingId } });
  if (rec.legalHold) throw new Error("Release the legal hold before deleting.");
  await deleteObject(rec);
  await db.recordingAccess.create({ data: { recordingId, userId: adminUserId, action: "DELETE" } });
}

/** Delete recordings past their retention date (skipping legal holds). Run from cron. */
export async function purgeExpiredRecordings() {
  const expired = await db.recording.findMany({
    where: { status: { in: ["COMPLETE", "FAILED"] }, legalHold: false, retainUntil: { lt: new Date() } },
  });
  for (const rec of expired) {
    try {
      await deleteObject(rec);
    } catch (e) {
      console.error("Failed to purge recording", rec.id, e);
    }
  }
  return expired.length;
}
