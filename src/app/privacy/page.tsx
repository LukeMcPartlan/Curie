import Link from "next/link";
import { BUSINESS_NAME, CONTACT_EMAIL, EFFECTIVE_DATE, LEGAL_ENTITY, MAILING_ADDRESS, RECORDING_RETENTION_DAYS } from "@/lib/legal";

export const metadata = { title: `Privacy Policy — ${BUSINESS_NAME}` };

// NOTE: This policy describes what the code in this repository actually does.
// If you change data collection, update this page too. Have an attorney review
// before launch.
export default function Privacy() {
  return (
    <article className="legal">
      <h1>Privacy Policy</h1>
      <p className="muted">Effective {EFFECTIVE_DATE}</p>

      <p>
        {BUSINESS_NAME} is built to collect as little information about students as possible. This policy explains
        what we collect, why, and the choices you have.
      </p>

      <h2>What we collect</h2>
      <h3>From students</h3>
      <ul>
        <li><strong>Email address</strong>, from the sign-in provider you choose (Google, Microsoft, or Apple). This is the only identifying information we keep about a student.</li>
        <li><strong>A sign-in link</strong>: the provider&apos;s name and an anonymous account number, so we recognize you next time. We do not keep your name, profile photo, or sign-in tokens from the provider.</li>
        <li><strong>Age group</strong> (18+, 13–17, or under 13) and your agreement to our policies, with the date and version.</li>
        <li><strong>Learning activity</strong>: assessment and practice answers, how long each question took, the topics you flagged or need to review, and how long you spent in tutoring sessions.</li>
        <li><strong>Bookings</strong>: session times, topics, tutors, attendance, payment status, cancellations, refunds, and any reviews you write.</li>
        <li><strong>Session recordings</strong> (see <a href="#recordings">Session recordings</a> below).</li>
      </ul>
      <h3>About parents and guardians (students under 18)</h3>
      <ul>
        <li>
          The parent or guardian&apos;s <strong>name and phone number</strong>. We use these only to confirm consent
          and to contact them about safety, account, or billing matters. They are never shown to tutors.
        </li>
      </ul>
      <h3>From parent and guardian accounts</h3>
      <ul>
        <li>Email address, the students they have linked, and an optional nickname for each student (seen only by that parent).</li>
      </ul>
      <h3>From tutors</h3>
      <ul>
        <li>Email address, display name, bio, timezone, availability, subjects, ratings, reviews, attendance records, and administrator evaluations.</li>
        <li>A mobile number, if the tutor chooses to receive text reminders. Tutors can turn texts off at any time or reply STOP.</li>
      </ul>
      <h3>Payments</h3>
      <p>
        Payments are handled by Stripe on Stripe&apos;s secure checkout page. Stripe collects your payment details and
        any information it needs for the transaction and receipt, under{" "}
        <a href="https://stripe.com/privacy" target="_blank" rel="noreferrer">Stripe&apos;s Privacy Policy</a>. We
        receive only a payment confirmation and reference number. We never see or store card numbers.
      </p>

      <h2>What we don&apos;t do</h2>
      <ul>
        <li>We don&apos;t collect students&apos; names, photos, addresses, schools, or phone numbers.</li>
        <li>We don&apos;t use advertising, analytics trackers, or tracking pixels.</li>
        <li>We don&apos;t sell or rent personal information, and we don&apos;t share it for targeted advertising.</li>
        <li>We don&apos;t use student information to build marketing profiles.</li>
      </ul>

      <h2>How we use information</h2>
      <ul>
        <li>To run the Service: sign-in, assessments, practice, scheduling, matching you with a tutor, and hosting sessions.</li>
        <li>To process payments, cancellations, and refunds.</li>
        <li>To keep students safe, enforce our <Link href="/terms">Terms</Link>, and investigate complaints.</li>
        <li>To evaluate tutor quality and reliability.</li>
        <li>To meet legal obligations.</li>
      </ul>

      <h2 id="recordings">Session recordings</h2>
      <p>
        Tutoring sessions may be recorded, including video, audio, screen sharing, and chat. A notice is shown in
        every session that is recorded.
      </p>
      <ul>
        <li><strong>Why:</strong> to protect student safety, check tutoring quality, and resolve disputes, such as a complaint or a question about whether a session took place.</li>
        <li><strong>Who can see them:</strong> authorized {BUSINESS_NAME} administrators, for those purposes, and a parent or guardian the student has linked to their account, for that student&apos;s own sessions. Tutors and students cannot access or download recordings. Every view, hold, and deletion is logged.</li>
        <li><strong>How long we keep them:</strong> {RECORDING_RETENTION_DAYS} days, then they are deleted automatically. We keep a recording longer only while it is needed to investigate a safety concern, complaint, or legal matter.</li>
        <li><strong>Where:</strong> encrypted cloud storage with access restricted to our systems.</li>
        <li><strong>Disclosure:</strong> we share a recording only when the law requires it, or when we believe it is necessary to protect a student. In that case we may share it with the student&apos;s parent or guardian or with law enforcement.</li>
      </ul>

      <h2>Who we share information with</h2>
      <p>We share information only with service providers that help us run the Service, under contracts that limit how they can use it:</p>
      <ul>
        <li>Sign-in providers (Google, Microsoft, Apple), only to verify your login</li>
        <li>Stripe, for payments and refunds</li>
        <li>Our video provider, to host live sessions and produce recordings</li>
        <li>Our email and text-message providers, to send session reminders to tutors</li>
        <li>Our hosting, database, and cloud-storage providers</li>
      </ul>
      <p>
        We may also disclose information if the law requires it, to protect the safety of any person, or as part of a
        merger or sale of the business. In a sale, the information would stay subject to this policy.
      </p>

      <h2>Parent and guardian access</h2>
      <p>
        A student can link a parent or guardian by giving them a one-time code from the student&apos;s Account page.
        A linked parent can see the student&apos;s class progress, time spent on practice questions and in sessions,
        session history, and session recordings. They can&apos;t change the student&apos;s work or book for them. The
        student can remove a parent&apos;s access at any time from their Account page.
      </p>

      <h2>Children&apos;s privacy (COPPA)</h2>
      <p>
        We do not let children under 13 use the Service until we have confirmed consent directly with a parent or
        guardian. Until then we keep only the information needed to get that consent, and we delete it if consent is
        not given. Parents and guardians of children under 13 may, at any time, review their child&apos;s
        information, have it deleted, or refuse further collection or use. To do so, contact {CONTACT_EMAIL}. We
        collect from children only the information reasonably needed to provide tutoring.
      </p>

      <h2>Students aged 13–17</h2>
      <p>
        Students aged 13–17 may use the Service with a parent or guardian&apos;s consent. Parents and guardians may
        ask us to review or delete their teen&apos;s information by contacting {CONTACT_EMAIL}.
      </p>

      <h2>Retention</h2>
      <ul>
        <li>Account and learning data: kept while your account is open.</li>
        <li>Session recordings: {RECORDING_RETENTION_DAYS} days, unless held for an investigation.</li>
        <li>
          Booking and payment records: kept as long as tax and accounting law requires. If you delete your account,
          these records stay in our books but are no longer linked to your email address.
        </li>
      </ul>

      <h2>Your choices and rights</h2>
      <ul>
        <li><strong>Delete your account</strong> at any time from your <Link href="/account">account page</Link>. This removes your email, sign-in link, assessment and practice history, and parent contact details.</li>
        <li><strong>Get a copy or a correction</strong> of your information by emailing {CONTACT_EMAIL}.</li>
        <li>Depending on where you live, you may have other rights under state privacy laws. Contact us and we will honor them as required.</li>
      </ul>

      <h2>Cookies</h2>
      <p>
        We use only one essential cookie, which keeps you signed in. We do not use advertising or analytics cookies.
      </p>

      <h2>Security</h2>
      <p>
        We use encryption in transit (HTTPS), restricted access, signed and expiring links for recordings, and access
        logging. No system is perfectly secure. If a breach affects your information, we will notify you as required by
        New York&apos;s SHIELD Act and other applicable law.
      </p>

      <h2>Changes</h2>
      <p>
        If we make material changes to this policy, we will ask you to review and accept it before you continue using
        the Service.
      </p>

      <h2>Contact</h2>
      <p>{LEGAL_ENTITY}<br />{MAILING_ADDRESS}<br />{CONTACT_EMAIL}</p>
    </article>
  );
}
