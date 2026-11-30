import { stripe } from "@/lib/stripe";
import { confirmPayment } from "@/lib/booking";
import { db } from "@/lib/db";
import { json } from "@/lib/api";

export async function POST(req: Request) {
  if (!stripe || !process.env.STRIPE_WEBHOOK_SECRET) return json({ error: "not configured" }, 501);
  let event;
  try {
    event = stripe.webhooks.constructEvent(
      await req.text(),
      req.headers.get("stripe-signature") ?? "",
      process.env.STRIPE_WEBHOOK_SECRET,
    );
  } catch {
    return json({ error: "bad signature" }, 400);
  }

  if (event.type === "checkout.session.completed") {
    const s = event.data.object;
    const bookingId = s.metadata?.bookingId;
    const paymentIntent = typeof s.payment_intent === "string" ? s.payment_intent : null;
    if (bookingId) {
      const r = await confirmPayment(bookingId, paymentIntent);
      if (!r.ok && paymentIntent) await stripe.refunds.create({ payment_intent: paymentIntent });
    }
  } else if (event.type === "checkout.session.expired") {
    const bookingId = event.data.object.metadata?.bookingId;
    if (bookingId)
      await db.booking.updateMany({ where: { id: bookingId, status: "PENDING_PAYMENT" }, data: { status: "EXPIRED" } });
  }
  return json({ received: true });
}
