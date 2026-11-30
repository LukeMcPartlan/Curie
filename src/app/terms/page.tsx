import Link from "next/link";
import {
  BUSINESS_NAME, CANCELLATION_WINDOW_HOURS, CONTACT_EMAIL, EFFECTIVE_DATE, GOVERNING_STATE, LEGAL_ENTITY,
  MAILING_ADDRESS, RECORDING_RETENTION_DAYS,
} from "@/lib/legal";

export const metadata = { title: `Terms of Service — ${BUSINESS_NAME}` };

// NOTE: Standard-form terms written for this product. Have a New York attorney
// review them before launch, and update src/lib/legal.ts with your legal entity,
// address, and contact email.
export default function Terms() {
  return (
    <article className="legal">
      <h1>Terms of Service</h1>
      <p className="muted">Effective {EFFECTIVE_DATE}</p>

      <p>
        These Terms of Service (&quot;Terms&quot;) are an agreement between you and {LEGAL_ENTITY} (&quot;{BUSINESS_NAME}&quot;,
        &quot;we&quot;, &quot;us&quot;). They govern your use of our website, practice tools, and online tutoring sessions
        (the &quot;Service&quot;). By creating an account or using the Service, you agree to these Terms, our{" "}
        <Link href="/privacy">Privacy Policy</Link>, and our <Link href="/refunds">Cancellation &amp; Refund Policy</Link>.
        If you do not agree, do not use the Service.
      </p>

      <h2>1. Who can use the Service</h2>
      <ul>
        <li><strong>Adults (18+)</strong> may use the Service on their own behalf.</li>
        <li>
          <strong>Students aged 13–17</strong> may use the Service only with the consent of a parent or legal guardian.
          The parent or guardian agrees to these Terms on the student&apos;s behalf and is responsible for the
          student&apos;s use of the Service and for any payments.
        </li>
        <li>
          <strong>Students under 13</strong> may use the Service only after we have confirmed consent directly with a
          parent or legal guardian, as required by the Children&apos;s Online Privacy Protection Act (COPPA).
        </li>
        <li>Tutors must be at least 18 years old and approved by us before they can be booked.</li>
      </ul>
      <p>
        You agree that the information you give us about your age and your parent or guardian is true. We may suspend
        an account if we believe it is not.
      </p>

      <h2>2. Your account</h2>
      <p>
        You sign in through a third-party provider such as Google, Microsoft, or Apple. You are responsible for keeping
        that account secure and for all activity under your {BUSINESS_NAME} account. Tell us right away at{" "}
        {CONTACT_EMAIL} if you think your account has been used without permission.
      </p>

      <h2>3. What the Service provides</h2>
      <ul>
        <li>
          <strong>Assessments and practice.</strong> Our placement assessment suggests topics to review. It is a study
          aid, not an official evaluation, grade, or prediction of exam results.
        </li>
        <li>
          <strong>Tutoring sessions.</strong> Live one-on-one online sessions with an approved tutor, held through our
          website with video, audio, screen sharing, and text chat.
        </li>
        <li>
          <strong>No guarantee of results.</strong> We work hard to help students improve, but we do not guarantee any
          particular grade, exam score, or academic outcome.
        </li>
      </ul>

      <h2>4. Booking and payment</h2>
      <p>
        Each session has a flat fee, shown before you pay. When you choose a time, we assign the highest-rated
        available tutor qualified in that topic. We may assign a different qualified tutor if the original tutor becomes
        unavailable. Payments are processed by our payment provider, Stripe. We do not receive or store your full card
        details. A booking is confirmed only after payment succeeds.
      </p>

      <h2>5. Cancellations and refunds</h2>
      <p>The full terms are in our <Link href="/refunds">Cancellation &amp; Refund Policy</Link>. In short:</p>
      <ul>
        <li>You get a full refund if you cancel at least {CANCELLATION_WINDOW_HOURS} hours before the session starts.</li>
        <li>You get a full refund if your tutor cancels or misses the session.</li>
        <li>
          There is no refund if you cancel less than {CANCELLATION_WINDOW_HOURS} hours before the session, or if you do
          not attend.
        </li>
      </ul>

      <h2 id="recording">6. Session recording</h2>
      <p>
        <strong>
          Tutoring sessions may be recorded, including video, audio, screen sharing, and chat, to protect student
          safety, maintain quality, and resolve disputes.
        </strong>{" "}
        By booking or joining a session, you (and, for minors, your parent or guardian) consent to this recording. A
        notice is shown in every session that is recorded. Recordings are kept for {RECORDING_RETENTION_DAYS} days and
        then deleted. We keep a recording longer only if it is needed to investigate a safety concern, complaint, or
        legal matter. Recordings can be viewed by authorized {BUSINESS_NAME} administrators and by a parent or guardian
        the student has linked to their account; each view is logged. Tutors and students cannot download recordings. Participants may not make their own recordings of a session
        without everyone&apos;s consent. See our <Link href="/privacy#recordings">Privacy Policy</Link> for details.
      </p>

      <h2>7. Conduct and safety</h2>
      <p>Everyone using the Service, students and tutors alike, agrees to:</p>
      <ul>
        <li>Be respectful. No harassment, bullying, hate speech, threats, or sexual or otherwise inappropriate content.</li>
        <li>
          Keep all tutoring communication on the {BUSINESS_NAME} platform. Do not ask for or share personal contact
          information (phone numbers, social media, home address) or arrange meetings or payments outside the Service.
        </li>
        <li>Not share sensitive personal information during sessions.</li>
        <li>Not record, screenshot, or redistribute sessions or other users&apos; content without consent.</li>
        <li>Not interfere with, attack, scrape, or misuse the Service.</li>
      </ul>
      <p>
        Report any safety concern to {CONTACT_EMAIL}. We may end a session, suspend or close accounts, keep relevant
        recordings, and contact parents, guardians, schools, or law enforcement when we believe it is necessary to
        protect a student or comply with the law.
      </p>

      <h2>8. Academic integrity</h2>
      <p>
        Tutors help students learn. They will not complete graded assignments, take tests or exams, or help with work
        that a student&apos;s school does not permit outside help on. Students are responsible for following their
        school&apos;s academic integrity rules.
      </p>

      <h2>9. Tutors</h2>
      <p>
        Tutors are approved by {BUSINESS_NAME} before they can be booked, and are rated on student reviews, attendance,
        and administrator evaluations. Tutors agree to these Terms and to any separate tutor agreement with us. Unless
        a separate written agreement says otherwise, tutors provide services as independent contractors.
      </p>

      <h2>10. Content and intellectual property</h2>
      <p>
        The Service, including its software, design, and original content, belongs to {BUSINESS_NAME} or its
        licensors. We give you a limited, personal, non-transferable right to use it for your own learning. Practice
        questions taken from past New York State Regents Examinations are cited to their original exams. These
        materials belong to the New York State Education Department. {BUSINESS_NAME} is not affiliated with or endorsed
        by the New York State Education Department. AP® is a trademark registered by the College Board, which is not
        affiliated with and does not endorse {BUSINESS_NAME}. Our AP practice questions are original.
      </p>

      <h2>11. Third-party services</h2>
      <p>
        The Service relies on third parties for sign-in (Google, Microsoft, Apple), payments (Stripe), video sessions,
        and data storage. Their own terms and privacy policies apply to your use of their services.
      </p>

      <h2>12. Disclaimers</h2>
      <p>
        THE SERVICE IS PROVIDED &quot;AS IS&quot; AND &quot;AS AVAILABLE.&quot; TO THE FULLEST EXTENT PERMITTED BY LAW,
        WE DISCLAIM ALL WARRANTIES, EXPRESS OR IMPLIED, INCLUDING WARRANTIES OF MERCHANTABILITY, FITNESS FOR A
        PARTICULAR PURPOSE, AND NON-INFRINGEMENT. WE DO NOT WARRANT THAT THE SERVICE WILL BE UNINTERRUPTED OR ERROR-FREE,
        OR THAT ANY CONTENT IS COMPLETE OR ACCURATE.
      </p>

      <h2>13. Limitation of liability</h2>
      <p>
        TO THE FULLEST EXTENT PERMITTED BY LAW, {BUSINESS_NAME.toUpperCase()} WILL NOT BE LIABLE FOR ANY INDIRECT,
        INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES, OR FOR ANY LOSS OF DATA, OPPORTUNITY, OR ACADEMIC
        RESULTS. OUR TOTAL LIABILITY FOR ANY CLAIM ABOUT THE SERVICE IS LIMITED TO THE AMOUNT YOU PAID US IN THE 12
        MONTHS BEFORE THE CLAIM AROSE. Some jurisdictions do not allow these limits, so they may not fully apply to you.
      </p>

      <h2>14. Indemnification</h2>
      <p>
        You agree to defend and indemnify {BUSINESS_NAME} against claims, damages, and costs (including reasonable
        attorneys&apos; fees) arising from your misuse of the Service or your violation of these Terms or of anyone
        else&apos;s rights.
      </p>

      <h2>15. Ending your account</h2>
      <p>
        You can delete your account at any time from your <Link href="/account">account page</Link>. We may suspend or
        close accounts that violate these Terms or put others at risk. Sections that by their nature should survive
        termination (including payment obligations, disclaimers, limitation of liability, and indemnification) will
        survive.
      </p>

      <h2>16. Governing law and disputes</h2>
      <p>
        These Terms are governed by the laws of the State of {GOVERNING_STATE}, without regard to its conflict-of-laws
        rules. Before filing any claim, you agree to contact us at {CONTACT_EMAIL} and try to resolve it informally for
        at least 30 days. Any dispute that is not resolved informally will be decided exclusively in the state or federal
        courts located in {GOVERNING_STATE}, except that either party may bring an individual claim in small claims
        court.
      </p>

      <h2>17. Changes to these Terms</h2>
      <p>
        We may update these Terms. If we make material changes, we will ask you to review and accept the new version
        before you continue using the Service.
      </p>

      <h2>18. Contact</h2>
      <p>
        {LEGAL_ENTITY}<br />{MAILING_ADDRESS}<br />{CONTACT_EMAIL}
      </p>
    </article>
  );
}
