-- Run once in Supabase: SQL Editor -> New query -> paste -> Run.

create table players (
  id text primary key,
  name text not null,
  start_weight_kg numeric(5,1) check (start_weight_kg between 30 and 300),
  workout_target int not null default 6 check (workout_target between 1 and 14)
);

create table weigh_ins (
  id uuid primary key default gen_random_uuid(),
  player_id text not null references players(id),
  date date not null,
  weight_kg numeric(5,1) not null check (weight_kg between 30 and 300),
  unique (player_id, date)
);

create table workouts (
  id uuid primary key default gen_random_uuid(),
  player_id text not null references players(id),
  date date not null,
  type text not null,
  minutes int not null check (minutes between 1 and 600)
);

create table tips (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null
);

insert into players (id, name) values
  ('t', 'T-Dog'), ('e', 'E-Dog'), ('a', 'A-Dog');

insert into tips (title, body) values
  ('Protein at every meal', 'Eggs, chicken, fish, yogurt or legumes keep you full for longer.'),
  ('Half a plate of vegetables', 'Start lunch and dinner by filling half the plate with vegetables.'),
  ('Quick shakshuka', 'Cook onion, pepper and tomatoes with cumin and paprika, crack in eggs, cover until set.'),
  ('Drink water first', 'Keep a bottle nearby and swap sweet drinks for water.');

-- The app has no logins: anyone who has the site can read and change the data.
alter table players enable row level security;
alter table weigh_ins enable row level security;
alter table workouts enable row level security;
alter table tips enable row level security;

create policy "open read" on players for select to anon using (true);
create policy "open update" on players for update to anon using (true) with check (true);
create policy "open all" on weigh_ins for all to anon using (true) with check (true);
create policy "open all" on workouts for all to anon using (true) with check (true);
create policy "open all" on tips for all to anon using (true) with check (true);

grant select, update on players to anon;
grant select, insert, update, delete on weigh_ins, workouts, tips to anon;

-- Cheers: no longer used by the app, kept because nothing is ever dropped.
create table cheers (
  id uuid primary key default gen_random_uuid(),
  from_id text not null references players(id),
  to_id text not null references players(id),
  date date not null,
  unique (from_id, to_id, date)
);
alter table cheers enable row level security;
create policy "open all" on cheers for all to anon using (true) with check (true);
grant select, insert, update, delete on cheers to anon;

-- Water tracker
create table water_logs (
  id uuid primary key default gen_random_uuid(),
  player_id text not null references players(id),
  date date not null,
  ml int not null check (ml between 50 and 2000)
);
alter table water_logs enable row level security;
create policy "open all" on water_logs for all to anon using (true) with check (true);
grant select, insert, update, delete on water_logs to anon;
