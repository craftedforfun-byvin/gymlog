-- GymLog schema. Paste into Supabase → SQL Editor → Run.

create table if not exists profiles (
  id uuid primary key references auth.users on delete cascade,
  body_weight_kg numeric default 70,
  unit text default 'kg' check (unit in ('kg','lb')),
  weekly_goal int default 4
);

create table if not exists exercises (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null,
  category text,
  created_at timestamptz default now(),
  unique (user_id, name)
);

create table if not exists workouts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null default 'Workout',
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  intensity text default 'moderate' check (intensity in ('light','moderate','vigorous')),
  calories int,
  notes text
);

create table if not exists sets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  workout_id uuid not null references workouts on delete cascade,
  exercise_id uuid not null references exercises on delete cascade,
  set_no int not null,
  reps int not null default 0,
  weight_kg numeric not null default 0,
  done boolean default false,
  created_at timestamptz default now()
);

create index if not exists sets_workout_idx on sets (workout_id);
create index if not exists sets_exercise_idx on sets (user_id, exercise_id);
create index if not exists workouts_user_idx on workouts (user_id, started_at desc);

-- Let signed-in users reach these tables through the Data API (RLS below still limits them to their own rows).
grant select, insert, update, delete on profiles, exercises, workouts, sets to authenticated;

-- Row-level security: each user only sees their own rows.
alter table profiles  enable row level security;
alter table exercises enable row level security;
alter table workouts  enable row level security;
alter table sets      enable row level security;

create policy "own profile" on profiles  for all using (id = auth.uid())      with check (id = auth.uid());
create policy "own exercises" on exercises for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own workouts" on workouts  for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own sets" on sets          for all using (user_id = auth.uid()) with check (user_id = auth.uid());
