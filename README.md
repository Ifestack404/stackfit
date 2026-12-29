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
