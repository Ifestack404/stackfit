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
- **Workout detail** — exercise checklist with sets/reps, per-exercise rest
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

Import this repo on Vercel (framework preset: Vite, no environment variables
needed). `vercel.json` rewrites all routes to `index.html` for React Router.

Built by [IFE STACK](https://ifeoluwaportfolio-ten.vercel.app/) — MVPs, web
apps & automations.
