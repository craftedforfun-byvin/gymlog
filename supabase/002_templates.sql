-- Migration 2: workout templates. Paste into Supabase → SQL Editor → Run (once).

create table if not exists templates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null,
  -- [{ "exercise_id": uuid, "sets": [{ "reps": 8, "weight_kg": 60 }, ...] }, ...]
  items jsonb not null default '[]',
  created_at timestamptz default now()
);

grant select, insert, update, delete on templates to authenticated;
alter table templates enable row level security;
create policy "own templates" on templates for all using (user_id = auth.uid()) with check (user_id = auth.uid());
