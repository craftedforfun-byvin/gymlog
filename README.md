# GymLog

Workout tracker: sets, reps, weights, calorie estimates and progress. Built with React + Vite + Supabase, and installable on your phone as a PWA.

## 1. Create the Supabase project (one time)

1. Sign up at https://supabase.com and create a new project (the free tier is fine).
2. Open **SQL Editor**, paste the contents of `supabase/schema.sql` and click **Run**.
3. Open **Project Settings → API** and copy the **Project URL** and the **anon public** key.
4. Optional, for quicker testing: in **Authentication → Providers → Email**, turn off "Confirm email".

## 2. Run it locally

```powershell
Copy-Item .env.example .env   # then paste your URL and anon key into .env
npm install
npm run dev
```

Open the URL Vite prints, create an account and log a workout.

## 3. Deploy (Vercel)

1. Push this folder to a GitHub repository (`.env` is git-ignored, so your keys stay out of it).
2. On https://vercel.com, click **Add New → Project** and import the repository. Vercel detects Vite automatically.
3. Add the environment variables `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`, then deploy.
4. In Supabase, go to **Authentication → URL Configuration** and set the Site URL to your Vercel URL.

The anon key is designed to be public. Your data is protected by the row-level security policies in `schema.sql`, which make sure each user can only read and write their own rows.

### Automatic deploys

This repository is connected to Vercel: every push to `main` deploys to https://gymlog-livid.vercel.app within a minute. The Supabase settings live in Vercel → Project → Settings → Environment Variables.

## 4. Install on Android

Open the deployed URL in Chrome, then use **⋮ → Add to Home screen / Install app**.

## Later: iOS and health sync

Wrap the app with Capacitor (`npx cap add ios` / `android`) and add a health plugin to write workouts to Apple Health (HealthKit) or Health Connect. Building for iOS needs a Mac or a cloud build service such as Codemagic, plus an Apple Developer account.

## Calories

`calories = MET × body weight (kg) × hours`. MET values: light 3.5, moderate 5, vigorous 6. Set your body weight in Profile. The result is an estimate, typically within ±20–30%.
