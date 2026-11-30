import { sendDueReminders } from "@/lib/reminder-job";
import { json } from "@/lib/api";

/**
 * Call every 5 minutes (free Vercel plans only allow daily crons, so use an
 * external scheduler such as cron-job.org; see DEPLOY.md) with header:
 *   Authorization: Bearer $CRON_SECRET
 */
export async function GET(req: Request) {
  if (!process.env.CRON_SECRET || req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`)
    return json({ error: "unauthorized" }, 401);
  return json(await sendDueReminders());
}
