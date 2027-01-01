# Weigh-Off: project notes

Weight-loss contest between T-Dog, E-Dog and A-Dog. Mobile-first web app, English.

## Decisions
- Vite + React + TypeScript, Supabase for data, Vercel for hosting. No backend server.
- No user accounts: whoever has the site can log for anyone. Everyone sees all weights.
- Weights stored in kg, shown as "92 kg (202.8 lb)".
- No prize or penalty.
- 6 rounds of 14 days from 2027-01-03. Per round: weight 50 (1.5% loss, capped),
  workouts 35 (each player's own target, capped), weigh-ins 15 (3 per week).
- Never reward losing faster than the cap.

## Layout
- `src/scoring.ts` rules, `src/data.ts` storage (demo mode without env vars), `src/App.tsx` screens.
- `supabase/schema.sql` database setup. Change it with new SQL, never by dropping data.
