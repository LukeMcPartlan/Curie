import { Prisma } from "@prisma/client";
import { DateTime } from "luxon";
import { db } from "./db";
import { BUSINESS_NAME } from "./legal";
import { sendEmail, sendSms, type SendResult } from "./notify";
import { dueReminder, REMINDERS, timeUntilText, type Channel } from "./reminders";
import { SITE_URL } from "./stripe";

/**
 * Send any tutor reminders that are due. Safe to run as often as you like:
 * each (booking, reminder, channel) is claimed in NotificationLog before
 * sending, so it goes out at most once even if two runs overlap.
 */
export async function sendDueReminders(now = new Date()) {
  const maxAhead = REMINDERS[0].minutesBefore * 60_000;
  const bookings = await db.booking.findMany({
    where: { status: "CONFIRMED", startsAt: { gt: now, lte: new Date(now.getTime() + maxAhead) } },
    include: { tutor: { include: { user: { select: { email: true } } } }, topic: { include: { course: true } } },
  });

  let sent = 0;
  for (const b of bookings) {
    const r = dueReminder(b.startsAt, now);
    if (!r) continue;
    const when = DateTime.fromJSDate(b.startsAt, { zone: b.tutor.timezone }).toFormat("cccc, LLL d 'at' h:mm a ZZZZ");
    const joinUrl = `${SITE_URL}/session/${b.id}`;
    const lead = `Your ${BUSINESS_NAME} session starts ${timeUntilText(b.startsAt, now)} (${when}).`;
    const what = `${b.topic.course.name}: ${b.topic.name}`;

    for (const channel of r.channels as Channel[]) {
      let recipient: string | null = null;
      if (channel === "EMAIL" && b.tutor.emailReminders) recipient = b.tutor.user.email;
      if (channel === "SMS" && b.tutor.smsOptIn && b.tutor.phone) recipient = b.tutor.phone;
      if (!recipient) continue;

      // Claim first; a unique-key clash means another run already handled it.
      try {
        await db.notificationLog.create({
          data: { bookingId: b.id, kind: r.kind, channel, recipient, status: "PENDING" },
        });
      } catch (e) {
        if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") continue;
        throw e;
      }

      let result: SendResult;
      if (channel === "EMAIL") {
        result = await sendEmail(
          recipient,
          `Reminder: tutoring session ${timeUntilText(b.startsAt, now)} — ${b.topic.name}`,
          `${lead}\n\nTopic: ${what}\n\nJoin from your tutor dashboard or here: ${joinUrl}\n` +
            `The room opens 10 minutes before the start time.\n\n— ${BUSINESS_NAME}`,
        );
      } else {
        result = await sendSms(recipient, `${BUSINESS_NAME}: ${lead} ${what}. Join: ${joinUrl} Reply STOP to opt out.`);
      }
      await db.notificationLog.update({
        where: { bookingId_kind_channel: { bookingId: b.id, kind: r.kind, channel } },
        data: { status: result.status, error: result.error ?? null },
      });
      if (result.status === "SENT") sent++;
    }
  }
  return { checked: bookings.length, sent };
}
