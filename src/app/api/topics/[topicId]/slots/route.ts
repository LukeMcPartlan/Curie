import { apiUser } from "@/lib/session";
import { openSlots } from "@/lib/booking";
import { json, unauthorized } from "@/lib/api";

export async function GET(_: Request, { params }: { params: Promise<{ topicId: string }> }) {
  if (!(await apiUser())) return unauthorized();
  const slots = await openSlots((await params).topicId);
  return json({ slots: slots.map((d) => d.toISOString()) });
}
