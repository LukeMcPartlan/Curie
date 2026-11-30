import Link from "next/link";
import { BUSINESS_NAME, CANCELLATION_WINDOW_HOURS, CONTACT_EMAIL, EFFECTIVE_DATE } from "@/lib/legal";

export const metadata = { title: `Cancellation & Refund Policy — ${BUSINESS_NAME}` };

export default function Refunds() {
  const h = CANCELLATION_WINDOW_HOURS;
  return (
    <article className="legal">
      <h1>Cancellation &amp; Refund Policy</h1>
      <p className="muted">Effective {EFFECTIVE_DATE}</p>

      <p>
        Each tutoring session has a flat fee, paid when you book. When you book a session, a tutor reserves that time
        for you. This policy keeps things fair to students and tutors.
      </p>

      <table>
        <thead><tr><th>What happens</th><th>Refund</th></tr></thead>
        <tbody>
          <tr><td>You cancel <strong>{h} hours or more</strong> before the session starts</td><td><strong>Full refund</strong></td></tr>
          <tr><td>Your tutor cancels the session</td><td><strong>Full refund</strong></td></tr>
          <tr><td>Your tutor doesn&apos;t show up for the session</td><td><strong>Full refund</strong> (automatic)</td></tr>
          <tr><td>You cancel <strong>less than {h} hours</strong> before the session starts</td><td>No refund</td></tr>
          <tr><td>You don&apos;t show up for the session</td><td>No refund</td></tr>
        </tbody>
      </table>

      <h2>How to cancel</h2>
      <p>
        Go to <Link href="/dashboard">My work</Link>, open the session, and choose <em>Cancel session</em>. Before you
        confirm, the page tells you whether the cancellation qualifies for a refund. You can cancel late to free up the
        tutor&apos;s time, but it will not be refunded.
      </p>

      <h2>Missed sessions</h2>
      <ul>
        <li>
          <strong>If your tutor misses the session:</strong> our system records who joins each session. If your tutor
          never joins, the session is marked as missed and you get a full refund automatically. You don&apos;t need to
          do anything.
        </li>
        <li>
          <strong>If you miss the session:</strong> your tutor kept that time for you, so missed sessions are not
          refunded.
        </li>
      </ul>

      <h2>Technical problems</h2>
      <p>
        If a session can&apos;t take place because of a problem on our side, contact us at {CONTACT_EMAIL} within 7
        days. We&apos;ll offer a refund or a free replacement session. Problems with your own device or internet
        connection are not covered, but please reach out and we&apos;ll do what we can.
      </p>

      <h2>How refunds are paid</h2>
      <p>
        Refunds go back to the original payment method through Stripe. They usually appear within 5–10 business days,
        depending on your bank. We don&apos;t give refunds in cash or as credit to another account.
      </p>

      <h2>Exceptions</h2>
      <p>
        In unusual circumstances, such as an emergency, we may grant a refund outside this policy at our discretion.
        Contact {CONTACT_EMAIL}.
      </p>
    </article>
  );
}
