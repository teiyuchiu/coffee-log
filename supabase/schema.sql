-- Run once in Supabase: SQL Editor -> New query -> paste -> Run
create table if not exists public.docs (
  collection text not null,
  id text not null,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (collection, id)
);

-- Row level security on with no policies: the public anon key can read nothing.
-- Only the server (service role key, kept in Vercel env vars) can access this table.
alter table public.docs enable row level security;
