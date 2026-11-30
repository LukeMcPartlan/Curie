import { requireUser } from "@/lib/session";
import { SessionRoom } from "./SessionRoom";
import { recordingConfigured } from "@/lib/recording";
import { RECORDING_RETENTION_DAYS } from "@/lib/legal";

export default async function SessionPage({ params }: { params: Promise<{ bookingId: string }> }) {
  const { bookingId } = await params;
  await requireUser(`/session/${bookingId}`);
  return <SessionRoom bookingId={bookingId} recorded={recordingConfigured} retentionDays={RECORDING_RETENTION_DAYS} />;
}
