# weigh-off

Weight-loss contest tracker for T-Dog, E-Dog and A-Dog.

## Setup
1. Supabase: create a project, then run `supabase/schema.sql` in the SQL Editor.
2. Vercel: import this repo and add the variables from `.env.example`.
3. Deploy. Without the variables the app runs in demo mode (data stays on one device).

## Local development
    npm install
    cp .env.example .env.local   # fill in your values
    npm run dev
