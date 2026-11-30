import { z } from "zod";
import { apiUser } from "@/lib/session";
import { confirmPayment, holdSlot } from "@/lib/booking";
import { db } from "@/lib/db";
import { SITE_URL, skipPayment, stripe } from "@/lib/stripe";
import { handleError, json, unauthorized } from "@/lib/api";

const Body = z.object({ topicId: z.string(), startsAt: z.string().datetime() });

export async function POST(req: Request) {
  const user = await apiUser();
  if (!user) return unauthorized();
  try {
    const { topicId, startsAt } = Body.parse(await req.json());
    const booking = await holdSlot(user.id, topicId, new Date(startsAt));

    if (!stripe) {
      if (!skipPayment) throw new Error("Payments are not configured.");
      await confirmPayment(booking.id, "dev-skip");
      return json({ redirectUrl: `/bookings/${booking.id}` });
    }

    const topic = await db.topic.findUniqueOrThrow({ where: { id: topicId }, include: { course: true } });
    // We don't pass the student's email to Stripe; Checkout asks for what it needs for the receipt.
    const checkout = await stripe.checkout.sessions.create({
      mode: "payment",
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: "usd",
            unit_amount: booking.amountCents,
            product_data: { name: `1-on-1 tutoring: ${topic.course.name} — ${topic.name}` },
          },
        },
      ],
      metadata: { bookingId: booking.id },
      expires_at: Math.floor(booking.holdExpiresAt.getTime() / 1000),
      success_url: `${SITE_URL}/bookings/${booking.id}?paid=1`,
      cancel_url: `${SITE_URL}/book/${topicId}?cancelled=1`,
    });
    await db.booking.update({ where: { id: booking.id }, data: { stripeSessionId: checkout.id } });
    return json({ redirectUrl: checkout.url });
  } catch (e) {
    return handleError(e);
  }
}
