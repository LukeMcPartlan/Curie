import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireOnboarded } from "@/lib/consent";
import { PRICE_CENTS } from "@/lib/booking";
import { SESSION_MINUTES } from "@/lib/scheduling";
import { SlotPicker } from "./SlotPicker";
import { CANCELLATION_WINDOW_HOURS } from "@/lib/legal";

export default async function BookPage({ params, searchParams }: {
  params: Promise<{ topicId: string }>; searchParams: Promise<{ cancelled?: string }>;
}) {
  const { topicId } = await params;
  const { cancelled } = await searchParams;
  await requireOnboarded(`/book/${topicId}`);
  const topic = await db.topic.findUnique({ where: { id: topicId }, include: { course: true } });
  if (!topic) notFound();
  return (
    <>
      <div className="small muted"><Link href={`/courses/${topic.course.slug}`}>{topic.course.name}</Link></div>
      <h1>Book a tutor: {topic.name}</h1>
      <p className="muted">
        {SESSION_MINUTES}-minute online session · ${(PRICE_CENTS / 100).toFixed(2)} flat fee.
        Pick a time — we&apos;ll match you with our highest-rated available tutor for this topic.
      </p>
      {cancelled && <p className="feedback bad">Payment was cancelled, so the time was released.</p>}
      <SlotPicker topicId={topicId} cancelHours={CANCELLATION_WINDOW_HOURS} />
    </>
  );
}
