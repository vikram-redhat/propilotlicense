-- API usage log (26 Dec 2026): one row per Claude API call made by the site (lib/ai/claude.ts)
-- and the QA scripts, with tokens and cost, so the Monday email can show the month's spend.
-- Run by hand in the SQL editor.

create table if not exists public.api_usage (
  id                 bigint generated always as identity primary key,
  created_at         timestamptz not null default now(),
  feature            text not null,
  model              text not null,
  input_tokens       integer not null default 0,
  output_tokens      integer not null default 0,
  cache_read_tokens  integer not null default 0,
  cache_write_tokens integer not null default 0,
  usd                numeric(12, 6) not null default 0
);
create index if not exists api_usage_created_at on public.api_usage (created_at);
alter table public.api_usage enable row level security;
revoke all on public.api_usage from anon, authenticated;
