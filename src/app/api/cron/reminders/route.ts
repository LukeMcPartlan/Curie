import { sendDueReminders } from "@/lib/reminder-job";
import { finalizeEndedSessions } from "@/lib/booking";
import { json } from "@/lib/api";
import { recordRun } from "@/lib/cron-log";

/**
 * The one job to schedule: call every 5 minutes (e.g. from cron-job.org; free
 * Vercel plans only allow daily crons) with header:
 *   Authorization: Bearer $CRON_SECRET
 *
 * Each run:
 *  1. sends tutor reminders that are due (24 h, 1 h, 15 min), each only once
 *  2. settles finished sessions (completed / no-shows, refunding tutor no-shows),
 *     releases abandoned unpaid holds, and deletes recordings past retention
 * Both steps only act on what's due, so running often is safe.
 */
export async function GET(req: Request) {
  if (!process.env.CRON_SECRET || req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`)
    return json({ error: "unauthorized" }, 401);
  try {
    const result = await recordRun("reminders", async () => ({
      reminders: await sendDueReminders(),
      sessions: await finalizeEndedSessions(),
    }));
    return json(result);
  } catch (e) {
    return json({ error: (e as Error).message }, 500);
  }
}
