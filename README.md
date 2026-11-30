# Regents & AP Tutoring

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

## Production setup checklist
1. **Postgres** (Neon, Supabase, RDS…) → `DATABASE_URL`, then `npm run db:deploy && npm run db:seed`
2. **Auth**: `AUTH_SECRET`, plus an OAuth app for each provider. Callback URL:
   `https://YOURDOMAIN/api/auth/callback/{google|microsoft-entra-id|apple}`
3. **Stripe**: secret key. Add a webhook to `/api/stripe/webhook` for
   `checkout.session.completed` and `checkout.session.expired`.
4. **LiveKit** (Cloud or self-hosted): URL/key/secret. Add a webhook to `/api/livekit/webhook`.
5. **Cron**: `GET /api/cron/finalize` every 15 minutes with `Authorization: Bearer $CRON_SECRET`
6. Deploy to any Node host (Vercel, Render, Fly…).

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
