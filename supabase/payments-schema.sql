-- StackFit payments + entitlements. Run in Supabase Dashboard -> SQL Editor
-- (after supabase/schema.sql). A verified Paystack payment records one
-- entitlement row; the app checks these rows on sign-in to restore access
-- on any device. Row Level Security: users only see/insert their own rows.
-- The unique reference stops the same payment being claimed twice.

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  reference text not null unique,
  entitlement_key text not null,          -- e.g. 'program:strength', 'plan:coaching-monthly'
  amount_kobo bigint not null,
  currency text not null default 'NGN',
  email text,
  status text not null default 'success',
  created_at timestamptz not null default now()
);

create table if not exists public.entitlements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  entitlement_key text not null,
  reference text not null unique,
  amount_kobo bigint,
  currency text not null default 'NGN',
  email text,
  created_at timestamptz not null default now(),
  unique (user_id, entitlement_key)
);

alter table public.payments enable row level security;
alter table public.entitlements enable row level security;

drop policy if exists "own payments read" on public.payments;
create policy "own payments read" on public.payments
  for select using (auth.uid() = user_id);
drop policy if exists "own payments insert" on public.payments;
create policy "own payments insert" on public.payments
  for insert with check (auth.uid() = user_id);

drop policy if exists "own entitlements read" on public.entitlements;
create policy "own entitlements read" on public.entitlements
  for select using (auth.uid() = user_id);
drop policy if exists "own entitlements insert" on public.entitlements;
create policy "own entitlements insert" on public.entitlements
  for insert with check (auth.uid() = user_id);
