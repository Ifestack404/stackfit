-- StackFit Supabase schema. Run this in Supabase Dashboard -> SQL Editor.
-- Tables sync per-user progress, bookings and favourite workouts.
-- Row Level Security: every user can only touch their own rows.

create table if not exists public.progress_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  entry_date date not null,
  weight numeric not null,
  waist numeric,
  chest numeric,
  created_at timestamptz not null default now(),
  unique (user_id, entry_date)
);

create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  ref text not null,
  coach_id text,
  coach_name text,
  booking_date date,
  booking_time text,
  goal text,
  note text,
  created_at timestamptz not null default now(),
  unique (user_id, ref)
);

create table if not exists public.favourites (
  user_id uuid not null references auth.users(id) on delete cascade,
  workout_id text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, workout_id)
);

alter table public.progress_entries enable row level security;
alter table public.bookings enable row level security;
alter table public.favourites enable row level security;

drop policy if exists "own progress" on public.progress_entries;
create policy "own progress" on public.progress_entries
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own bookings" on public.bookings;
create policy "own bookings" on public.bookings
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own favourites" on public.favourites;
create policy "own favourites" on public.favourites
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
