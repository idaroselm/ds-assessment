-- Sign-in lockout for the evaluator dashboard. Run once in Supabase: SQL Editor → New query → paste → Run.
-- Safe to run more than once.
create table if not exists public.login_attempts (
  key           text primary key,          -- 'ip:<address>' or 'global'
  failures      integer not null default 0,
  window_start  timestamptz not null default now(),
  locked_until  timestamptz
);

-- Same lockdown as the candidates table: only the app's server (service-role key) can read or write it.
alter table public.login_attempts enable row level security;
