# Putting Curie Tutoring online (free test site)

Hosting: **Vercel** (website) + **Neon** (database). Both have free plans, and everything is done in the browser.

> Vercel's free "Hobby" plan is for non-commercial use. It's fine for a test site; before taking real
> customers, upgrade to Vercel Pro or move to another host.

## 1. Create the project on Vercel
1. Go to **vercel.com** → **Sign Up** → **Continue with GitHub**.
2. **Add New… → Project** → find **CurieTutoring** → **Import**.
3. Open **Environment Variables** and add:

   | Name | Value |
   |---|---|
   | `AUTH_SECRET` | a random string; get one at https://generate-secret.vercel.app/32 |
   | `TEST_MODE` | `true` |
   | `TEST_LOGIN_CODE` | a password you choose, 8+ characters. Only people with it can sign in. |
   | `ADMIN_EMAILS` | the email you'll sign in with as the admin |
   | `CRON_SECRET` | another random string |

4. Click **Deploy**. **The first build will fail** because there's no database yet. That's expected.

## 2. Add the free database
1. In the project, open the **Storage** tab → **Create Database** → **Neon** (Serverless Postgres) → choose the
   free plan → **Create** and connect it to the project. This adds `DATABASE_URL` automatically.
2. Go to **Deployments** → the failed deployment → **⋯ → Redeploy**.

The build sets up the tables and loads the 20 courses and demo questions, which takes about 2 minutes.
Then click **Visit**. Your site is at `https://curie-tutoring-xxxx.vercel.app`.

3. Add one more environment variable, `NEXT_PUBLIC_SITE_URL` = that address, and redeploy once more.

## 3. Sign in and test
Choose **Test login**, enter any email, and enter your access code. Use different emails for different roles
(e.g. `tutor1@test.com`, `student1@test.com`, and your admin email). Use a private window for each role. Pages on
the test site show a yellow "Test site" banner, and search engines are told not to index it.

Every time new code is pushed to GitHub, Vercel redeploys automatically.

## Session reminders (tutors)
Tutors get an email 24 hours before each session, and an email + text 1 hour and 15 minutes before.

1. **Timer:** free Vercel plans can only run scheduled jobs once a day, so use **cron-job.org** (free):
   create a job for `https://YOUR-SITE/api/cron/reminders`, every **5 minutes**, and under **Advanced → Headers**
   add `Authorization` = `Bearer YOUR_CRON_SECRET`. Add a second job for `/api/cron/finalize`, every 15 minutes,
   with the same header. It marks finished sessions, refunds tutor no-shows, and deletes old recordings.
2. **Email:** sign up at **resend.com** → add and verify your domain → create an API key. In Vercel add
   `RESEND_API_KEY` and `EMAIL_FROM` (e.g. `Curie Tutoring <reminders@yourdomain.com>`).
3. **Texts (optional):** sign up at **twilio.com** → buy a number → complete **A2P 10DLC** registration (required
   for texting US numbers; takes a few days). Add `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM_NUMBER`.

Until email and text are set up, reminders are logged instead of sent, and nothing else is affected.

## Optional: video sessions
1. Sign up at **cloud.livekit.io** (free tier) → create a project → **Settings → Keys**.
2. Add `NEXT_PUBLIC_LIVEKIT_URL` (the `wss://…` URL), `LIVEKIT_API_KEY`, and `LIVEKIT_API_SECRET` in Vercel.
3. In LiveKit → **Settings → Webhooks**, add `https://YOUR-SITE/api/livekit/webhook`. This tracks attendance
   and starts recordings.
4. Redeploy.

## Before real launch
- Remove `TEST_MODE` and `TEST_LOGIN_CODE`.
- Add real sign-in: Google, Microsoft, and/or Apple (see README). Callback URL:
  `https://YOUR-DOMAIN/api/auth/callback/google`, etc.
- Add Stripe keys and the Stripe webhook (see README).
- Free plans run the session clean-up job once a day; on a paid plan, change `vercel.json` to every 15 minutes.
- Get the legal pages reviewed and fill in the `NEXT_PUBLIC_*` business details.
