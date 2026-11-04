-- Run this once in Supabase: Dashboard → SQL Editor → New query → paste → Run.
create table if not exists public.candidates (
  id                 uuid primary key,
  token              text not null unique,
  name               text not null,
  email              text,
  time_limit_minutes integer not null,
  expires_at         timestamptz not null,
  created_at         timestamptz not null default now(),
  started_at         timestamptz,
  submitted_at       timestamptz,
  answers            jsonb not null default '{}'::jsonb,
  meta               jsonb not null default '{}'::jsonb,
  scores             jsonb not null default '{}'::jsonb,
  overall_feedback   text,
  scored_by          text,
  scored_at          timestamptz
);

create index if not exists candidates_created_at_idx on public.candidates (created_at desc);

-- Lock the table down: with RLS on and no policies, the public "anon" key can't read or write anything.
-- The app talks to the database only from the server, using the service-role key.
alter table public.candidates enable row level security;
