# Weigh-Off: project notes

Weight-loss contest between T-Dog, E-Dog and A-Dog. Mobile-first web app, English.

## Decisions
- Vite + React + TypeScript, Supabase for data, Vercel for hosting. No backend server.
- No user accounts: whoever has the site can log for anyone. Everyone sees all weights.
- Weights stored in kg, shown as "92 kg (202.8 lb)".
- No prize or penalty.
- 6 rounds of 14 days from 2027-01-01. Per round: weight 70 (1.5% loss, capped),
  workouts 20 (each player's own target, capped), water 10 (each day earns its share in proportion up to 2 L; no extra for more).
- One weigh-in per round, in its last 3 days, compared with the previous one (or starting weight).
- Tasks tab (per player, derived from data, not stored): starting weight, weigh-in, water today,
  workouts left. The board shows each player's open task count.
- Never reward losing faster than the cap.
- Weight is the main goal. The race track covers the whole contest (never resets), and each
  card shows % change since the starting weight.
- Game layer (`src/game.ts`, `src/Pixel.tsx`, `src/retro.css`) is cosmetic: it never changes scores,
  never punishes, dogs are never sad or sick. Original art only.
- Mostly used on phones: keep screens clean and quiet. One compact card per player, extra detail
  behind a tap. No team boss and no cheer buttons (owner removed them).

## Layout
- `src/scoring.ts` rules, `src/data.ts` storage (demo mode without env vars), `src/App.tsx` screens.
- `supabase/schema.sql` database setup. Change it with new SQL, never by dropping data.
