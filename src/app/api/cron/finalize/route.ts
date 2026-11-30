import { finalizeEndedSessions } from "@/lib/booking";
import { json } from "@/lib/api";

// Call every ~15 minutes from your host's scheduler with header: Authorization: Bearer $CRON_SECRET
export async function GET(req: Request) {
  if (!process.env.CRON_SECRET || req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`)
    return json({ error: "unauthorized" }, 401);
  return json({ finalized: await finalizeEndedSessions() });
}
