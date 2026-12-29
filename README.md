# StackFit — Fitness Coaching Platform (Concept Demo)

A complete fitness coaching web app concept built by **IFE STACK** for gyms and
fitness coaches who currently take bookings and payments by DM.

**Honest label:** this is a concept demo. Coaches, testimonials and prices are
sample/demo data, bookings and sign-ups are stored only in the visitor's
browser (localStorage), and no real payment is taken. A client version connects
real coaches, accounts, and Paystack (NGN) / Stripe (USD) checkout.

## What's inside

- **Home** — hero with today's workout, weekly goal ring, streak, featured
  programs, coaches, labelled demo testimonials, FAQ teaser and CTA
- **Programs** — 8 coached tracks (strength, fat loss, muscle, home, endurance,
  mobility, glute lab, comeback) with USD/NGN pricing
- **Workout library** — 18 guided workouts, search by workout or exercise,
  filter by goal / level / equipment, favourites, sort, empty states
- **Workout detail** — exercise checklist with sets/reps, **form video for every
  exercise** (YouTube embeds, tap-to-play with poster), per-exercise rest
  timer, progress bar, add-to-week, log workout to update streak
- **Plan builder** — assign workouts to each day, templates (3-Day Starter,
  5-Day Muscle Split, Home Only), weekly minutes/calorie totals
- **Progress tracker** — weight/waist/chest entries with SVG trend charts,
  streak and workout counts, seeded sample history
- **Calculators** — BMI, TDEE calories, goal target and protein target
- **Coaches** — 4 demo coach profiles (Lagos, Abuja, Houston, Atlanta)
- **Booking** — free consultation form with coach/date/time/goal and a
  confirmation reference
- **Membership** — 3 tiers, monthly/yearly toggle, USD/NGN toggle, demo
  checkout dialog, FAQ accordion
- **Dashboard** — today's session, weekly ring, streak, next booking, recent
  activity
- **Account** — demo sign-in stored locally
- Dark/light mode, mobile tab bar, shadcn-style UI components, IFE STACK
  branding with hire CTA

## Run locally

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```

## Deploy

Import this repo on Vercel (framework preset: Vite). No environment variables
are needed for the demo; add the Supabase ones below to enable real accounts.
`vercel.json` rewrites all routes to `index.html` for React Router. Every push
to `main` auto-deploys.

## Supabase (real accounts + sync)

Without Supabase the app runs fully on localStorage. To turn on real
sign-in and cross-device sync of progress, bookings and favourites:

1. Go to [supabase.com](https://supabase.com) -> **New project** (name: `stackfit`, free plan is fine).
2. Open **SQL Editor**, paste everything in [`supabase/schema.sql`](supabase/schema.sql), click **Run**.
   This creates `progress_entries`, `bookings`, `favourites` with Row Level
   Security so users only see their own rows.
3. Go to **Project Settings -> API** and copy the **Project URL** and the
   **anon / publishable key**. Never copy the `service_role` key into the app
   or paste any key in chat.
4. In Vercel -> your stackfit project -> **Settings -> Environment Variables** add:
   - `VITE_SUPABASE_URL` = the Project URL
   - `VITE_SUPABASE_ANON_KEY` = the anon / publishable key
5. **Redeploy** in Vercel (Deployments -> ... -> Redeploy). The Account page
   now shows real email/password sign-in, and data syncs when signed in.
   (Optional: Supabase -> Authentication -> Providers -> Email: turn off
   "Confirm email" if you want instant sign-up during demos.)

## Google sign-in

The Account page has a "Continue with Google" button (Supabase OAuth). Until
the steps below are done it shows a friendly "not switched on yet" message
and email/password keeps working. To switch it on:

1. **Google Cloud Console** (console.cloud.google.com) -> APIs & Services ->
   Credentials -> **Create credentials -> OAuth client ID** -> Application
   type: **Web application**, name: `StackFit`.
   - Authorized JavaScript origins: `https://stackfit-cyan.vercel.app`
   - Authorized redirect URIs:
     `https://ptjchexgmotsqvftwniw.supabase.co/auth/v1/callback`
   - Create, then copy the **Client ID** and **Client secret**.
2. **Supabase Dashboard** -> Authentication -> Providers -> **Google**:
   enable it, paste the Client ID + Client secret there, Save. Never paste
   the secret in chat or commit it to this repo.
3. **Supabase Dashboard** -> Authentication -> URL Configuration:
   - Site URL: `https://stackfit-cyan.vercel.app`
   - Redirect URLs (allowlist): `https://stackfit-cyan.vercel.app` and
     `https://stackfit-cyan.vercel.app/account`

No redeploy needed — the button starts working as soon as the provider is
enabled. Signed-in Google users see their Google name/avatar on the Account
page and sync like email accounts.

## Mobile app

**Installable PWA (works now, no store needed):** the site ships a web app
manifest, icons and a service worker. On Android Chrome / desktop Chrome an
"Install StackFit app" button appears (footer + Account page); on iPhone,
Safari -> Share -> **Add to Home Screen**. It opens full-screen with its own
icon and caches the app shell for offline opening. Exercise videos still need
internet (they stream from YouTube).

**Native Android / iOS via Capacitor** (config already in
`capacitor.config.json`, appId `com.ifestack.stackfit`):

```bash
npm install
npm run build
npx cap add android   # needs Android Studio
npx cap add ios       # needs a Mac with Xcode
npm run cap:sync      # rebuild web + sync into native projects
npx cap open android  # or: npx cap open ios
```

Publishing to Google Play / App Store needs your own developer accounts
(Google Play Console one-time fee, Apple Developer yearly fee) and store
listing/review — the wrapped app itself is the same StackFit codebase.

Built by [IFE STACK](https://ifeoluwaportfolio-ten.vercel.app/) — MVPs, web
apps & automations.
