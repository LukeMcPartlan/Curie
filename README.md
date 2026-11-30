# Curie Tutoring

A for-profit 1-on-1 tutoring site. Students pick a class (NYS Regents or AP, math and
science) and take an adaptive multiple-choice placement check. Then they practice or
book a tutor for the topics they need. Sessions run on the site with video, audio,
screen sharing, and chat.

**Stack:** Next.js 15 (App Router) · PostgreSQL + Prisma · Auth.js (Google / Microsoft / Apple)
· Stripe Checkout · LiveKit (WebRTC video) · Vitest

## Quick start (local)

```bash
cp .env.example .env        # set DATABASE_URL; set DEV_LOGIN=true and DEV_SKIP_PAYMENT=true for local testing
npm install
npx prisma migrate dev      # create tables
npm run db:seed             # 20 courses + topics, demo questions
npm run dev                 # http://localhost:3000
npm test                    # unit tests: assessment engine, rating, scheduling
```

With `DEV_LOGIN=true` you can sign in with any email. Emails listed in `ADMIN_EMAILS`
become admins. Both dev flags have no effect in production.

## How it works

### Student privacy: email only
* Each SSO provider's `profile()` returns only id + email, and OAuth scopes ask for
  `openid email` only.
* `src/lib/auth-adapter.ts` saves only the email and the provider account link. It drops
  names, photos, and OAuth access/refresh tokens.
* Students show up as "Student" in video rooms. Tutors never see a student's email.
* There's no analytics or tracking. Chat goes over the video room's data channel and is
  never stored.
* Stripe collects payment details on its own hosted page. We never see card data.

### Adaptive assessment (`src/lib/assessment/engine.ts`)
Topics are walked in course order (`prisma/catalog.ts`).
* **Correct** → next topic.
* **Wrong** → another question from the same topic.
* **Two wrong** → topic marked *Needs review*, then step **back** to the prior topic to
  check the prerequisite. A correct re-check confirms that topic and skips past the failed one.
* **Flag** (any question) → topic marked for review, move on.
* Topics with no questions are skipped. Questions never repeat within an assessment.
* The run always ends (proven by unit tests, including 500 random runs).

### Booking & matching (`src/lib/booking.ts`, `src/lib/scheduling.ts`)
* Tutors set weekly availability in their own timezone and choose the topics they teach.
* Students see the open start times for a topic, without tutor names. A time is open if any
  approved, qualified tutor is free then.
* On booking, the **highest-rated** qualified tutor who's free is chosen (ties go to the
  lighter load). This runs in a SERIALIZABLE transaction, so the same tutor-slot can't be
  double-booked.
* The slot is held for 31 minutes during Stripe Checkout. The webhook confirms it. If a
  payment arrives after the hold lapsed and the slot is gone, it's refunded automatically.

### Tutor rating (`src/lib/rating.ts`)
Aggregate score from 1 to 5:
* 50% student reviews, smoothed toward a prior so one 5-star review doesn't dominate
* 30% admin assessments (average of the last 5)
* 20% reliability (each missed session weighs 3× a held one)

The score is recomputed on every review, assessment, and session outcome. Weights live in
`RATING_CONFIG`.

### Sessions
`/session/[bookingId]` uses LiveKit's `VideoConference` component (camera, mic, screen
share, chat). Only the booked student and tutor can get a room token, and only from
10 minutes before the start until 15 minutes after the end. The LiveKit webhook records
who joined. `/api/cron/finalize` (run every 15 min) marks each session completed, student
no-show, or **tutor no-show** (a missed session, which counts against the rating). Admins
can override this.

### Account types
| Type | How they join | What they see |
|---|---|---|
| **Student** | Sign in → "I'm a student" (age + parent consent if under 18) | My classes with colored topic squares → topic pages with practice and **Request a tutor** on every question; sessions |
| **Parent** | Sign in → "I'm a parent or guardian", then enter a link code from their student's Account page | Each linked student's squares, time on questions and in sessions, session history, and recordings (each view logged) |
| **Tutor** | Apply at `/tutor`, approved by an admin | Availability, topics, scheduled sessions (with the question the student asked about), reminder settings, **My stats** |
| **Admin** | Email listed in `ADMIN_EMAILS` | Everything: **Users** directory with a page for every account, tutors, sessions, refunds, recordings, question bank |

**Topic squares** (`src/lib/mastery.ts`): green = 4 of the last 5 answers correct (or passed in the assessment);
red = missed/flagged in the assessment or under 50% recently; yellow = in progress; blank = not started. Mastering a
topic in practice clears its review flag.

**Tutor stats** (`src/lib/tutor-stats.ts`): sessions per class and per topic; review average and written feedback
per class update only after every 10 completed sessions in that class, with feedback in scrambled order, so tutors
can't tell which student said what. Admins also see live figures.

**Reminders** (`src/lib/reminders.ts`, `/api/cron/reminders`): 24 h email; 1 h and 15 min email + text. Each is
sent at most once. Texts only go to tutors who opted in with a phone number. Setup is in DEPLOY.md.

**Time tracking:** each question's time on screen (capped at 5 minutes) and time in session rooms (from video
join/leave events).

### Consent & onboarding (`src/app/welcome`, `src/lib/consent*.ts`)
Before using any student feature, a student must:
* choose an age group: **18+**, **13–17**, or **under 13**
* if under 18: confirm their parent or guardian consents, and enter the parent's **name and phone**
* agree to the Terms of Service, Privacy Policy, and Refund Policy
* acknowledge that **sessions may be recorded for safety**

Under-13 accounts stay locked until an admin calls the parent and clicks **Verified by phone** on `/admin` (COPPA).
**Not verified — delete** erases the child's data. Consents are append-only `ConsentRecord` rows that store the terms
version. Bumping `TERMS_VERSION` in `src/lib/legal.ts` makes everyone re-accept. Tutors accept the terms, the
recording policy, and confirm they're 18+ when they apply. Parent contact details appear only on `/admin`, never
to tutors.

### Cancellations & refunds (`src/lib/refunds.ts`)
| Situation | Refund |
|---|---|
| Student cancels ≥ 24h before | Full, automatic |
| Student cancels < 24h before | None (they can still cancel to free the slot) |
| Student no-show | None |
| Tutor cancels / tutor no-show | Full, automatic |
| Admin | Can cancel + refund, or give a discretionary refund |

Students must tick the refund-policy checkbox at checkout; the API rejects bookings without it and stores
`refundPolicyAcceptedAt`. Refunds go through Stripe with an idempotency key, and a booking can never be refunded twice.

### Session recordings (`src/lib/recording.ts`, `/admin/recordings`)
* When someone joins a session room, LiveKit **Egress** starts recording the whole room (video, audio, screen
  share) to an MP4. The file uploads straight to your S3-compatible bucket and never passes through this app.
* Every recorded session shows a visible "this session is recorded" notice.
* Recordings auto-delete after `RECORDING_RETENTION_DAYS` (default 30) via the cron, unless an admin places a
  **hold** (with a reason) for an investigation.
* Admins view recordings through 15-minute signed links. Every view, hold, and deletion is written to an audit log.
* Needs: `RECORDING_ENABLED=true`, LiveKit configured with its webhook pointed at `/api/livekit/webhook`, and a
  bucket. Use AWS S3, or Cloudflare R2 (no download fees). Make the bucket **private**, with server-side
  encryption enabled.

### Legal pages
`/terms`, `/privacy`, `/refunds`. These are standard-form documents written to match what the code actually does.
**Have a New York attorney review them before launch.** Set your legal entity name, address, and contact
email with the `NEXT_PUBLIC_*` variables.

### Account deletion
`/account` → removes email (anonymised), sign-in links, consents/parent info, and learning history. Booking and
payment rows remain for accounting, unlinked from the person.

## Free online test site
See **[DEPLOY.md](DEPLOY.md)**: Vercel + Neon, about 15 minutes of clicking, with test-mode login.

## Production setup checklist
1. **Postgres** (Neon, Supabase, RDS…) → `DATABASE_URL`, then `npm run db:deploy && npm run db:seed`
2. **Auth**: `AUTH_SECRET`, plus an OAuth app for each provider. Callback URL:
   `https://YOURDOMAIN/api/auth/callback/{google|microsoft-entra-id|apple}`
3. **Stripe**: secret key. Add a webhook to `/api/stripe/webhook` for
   `checkout.session.completed` and `checkout.session.expired`.
4. **LiveKit** (Cloud or self-hosted): URL/key/secret. Add a webhook to `/api/livekit/webhook`.
5. **Cron**: `GET /api/cron/finalize` every 15 minutes with `Authorization: Bearer $CRON_SECRET`
   (settles sessions, refunds tutor no-shows, purges expired recordings)
6. **Recording bucket** (private, encrypted) + `RECORDING_*` variables
7. Fill in `NEXT_PUBLIC_LEGAL_ENTITY`, `NEXT_PUBLIC_CONTACT_EMAIL`, `NEXT_PUBLIC_MAILING_ADDRESS`, and get the legal pages reviewed
8. Deploy to any Node host (Vercel, Render, Fly…).

## Map
```
prisma/schema.prisma        data model
prisma/catalog.ts           courses + ordered topics
data/questions/             question bank JSON (format in README there)
src/lib/assessment/         engine (pure) + service (DB)
src/lib/booking.ts          slots, holds, payment confirmation, outcomes, rating recompute
src/app/                    pages: /, /courses/[slug], /assess, /practice, /book, /bookings, /session, /tutor, /admin
tests/                      unit tests
```
