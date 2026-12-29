# WatchFlow

Plan your binge-watching. Pick a show and a finish date, choose which days you watch, and WatchFlow spreads the episodes out and tells you how much to watch each day.
Next.js (App Router) · TypeScript · Tailwind CSS · Supabase · TVmaze.

Rebuilt from the original Base44 app (smart-watch-pacing.base44.app) with the same screens, theme and scheduling math.

## Features

- **Dashboard** – your watchlist with active / episodes left / minutes to watch today / completed, filters (All, Active, Paused, Completed), and a card per show with progress and pace (green on track, amber tight, red behind or overdue).
- **Add a Show** – search any TV show (TVmaze fills in episodes, seasons, runtime and poster), set episodes already watched, a goal finish date and your watch days, and see a schedule preview before saving.
- **Show page** – +/- episodes watched, pause/resume, change the target date, delete, and per-day pace.
- **Full schedule** – every watch session from today to the finish date.
- **Calendar** – month, week and day views across all your shows; the day view lists real episode titles and lets you tick them off.
- **Accounts** – email and password, Google sign-in, forgot password. Each person sees only their own shows.

## Run it

```bash
npm install
cp .env.example .env.local   # optional – see below
npm run dev                  # http://localhost:3000
```

With no Supabase keys, the app runs in **demo mode**: shows are saved in your browser (localStorage).

Tests for the scheduling logic: `npm test`.

## Connect Supabase

1. Create a project at [supabase.com](https://supabase.com).
2. In the SQL editor, run `supabase/migrations/0001_init.sql`. It creates the `show_plans` table with row-level security (each user sees only their own rows). It's safe to re-run.
3. In **Authentication → URL Configuration**, set the Site URL to your production URL and add `http://localhost:3000/auth/callback` and `https://<your-domain>/auth/callback` to the redirect URLs.
4. Put the project URL and anon key (Project Settings → API) in `.env.local`:
   ```
   NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
   ```
5. Restart and create an account.

### Google sign-in (optional)

1. In [Google Cloud Console](https://console.cloud.google.com/apis/credentials), create an OAuth client ID (Web application). Add `https://xxxx.supabase.co/auth/v1/callback` as an authorized redirect URI.
2. In Supabase, **Authentication → Sign In / Providers → Google**: turn it on and paste the client ID and secret.

Without this, the "Continue with Google" button shows an error; email sign-in still works.

## Deploy on Vercel

1. Import this repo at [vercel.com/new](https://vercel.com/new).
2. Add the two environment variables from `.env.local`.
3. Deploy. To pick the address, rename the project (Settings → General) or add a domain (Settings → Domains), then add that URL's `/auth/callback` to Supabase's redirect URLs.

## Show data

Show search, episode counts and episode titles come from [TVmaze](https://www.tvmaze.com/api) (free, no key needed), called straight from the browser. The Base44 version asked an AI to search the web for these, which was slower and sometimes wrong.

## Project layout

```
src/app/                 routes: / (dashboard), /add, /show/[id], /show/[id]/schedule, /calendar, /login, /reset-password
src/components/          UI (Dashboard, AddShow, ShowDetail, ShowSchedule, CalendarView, LoginForm, ui)
src/lib/schedule.ts      the scheduling and pace math
src/lib/tvmaze.ts        show search, details and episode titles
src/lib/data/            Repo interface + SupabaseRepo and LocalRepo (demo) implementations
supabase/migrations/     database schema and RLS
```
