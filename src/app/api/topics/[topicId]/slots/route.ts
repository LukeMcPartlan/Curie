import { apiOnboardedUser } from "@/lib/consent";
import { openSlots } from "@/lib/booking";
import { json } from "@/lib/api";

export async function GET(_: Request, { params }: { params: Promise<{ topicId: string }> }) {
  const auth = await apiOnboardedUser();
  if (!auth.user) return json({ error: auth.error }, auth.status);
  const slots = await openSlots((await params).topicId);
  return json({ slots: slots.map((d) => d.toISOString()) });
}
