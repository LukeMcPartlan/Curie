import { requireUser } from "@/lib/session";
import { SessionRoom } from "./SessionRoom";

export default async function SessionPage({ params }: { params: Promise<{ bookingId: string }> }) {
  const { bookingId } = await params;
  await requireUser(`/session/${bookingId}`);
  return <SessionRoom bookingId={bookingId} />;
}
