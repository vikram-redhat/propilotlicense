-- 2026-12-13. Run by hand in the Supabase SQL editor.
--
-- The weekly trend digest (lib/trends/digest.ts, app/api/cron/trends).
--   trend_items: everything the digest has seen, so nothing is suggested twice.
--     status 'new'     seen, not yet in an email
--            'sent'    in an email; left out of later digests
--            'ignored' set by hand to keep something out for good
--   trend_runs: one row per run, with each source's result, so a source failing twice in a
--     row is flagged at the top of the email.
-- New tables only; no existing data changes, so no backup needed. Server only (no policies).
BEGIN;

CREATE TABLE IF NOT EXISTS public.trend_items (
  id            bigserial PRIMARY KEY,
  source        text NOT NULL,          -- gsc-new, gsc-rising, gsc-weak, gsc-gap, dgca, official-news, news
  title         text NOT NULL,
  url           text,
  published_at  timestamptz,
  first_seen_at timestamptz NOT NULL DEFAULT now(),
  sent_at       timestamptz,
  fingerprint   text NOT NULL UNIQUE,
  status        text NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'sent', 'ignored')),
  data          jsonb
);
CREATE INDEX IF NOT EXISTS trend_items_status ON public.trend_items (status, first_seen_at DESC);
ALTER TABLE public.trend_items ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.trend_items FROM anon, authenticated;

CREATE TABLE IF NOT EXISTS public.trend_runs (
  id          bigserial PRIMARY KEY,
  ran_at      timestamptz NOT NULL DEFAULT now(),
  trigger     text NOT NULL,            -- cron, manual
  ok          boolean NOT NULL,
  error       text,
  sources     jsonb NOT NULL DEFAULT '[]',
  emailed     text,
  suggestions integer
);
CREATE INDEX IF NOT EXISTS trend_runs_ran_at ON public.trend_runs (ran_at DESC);
ALTER TABLE public.trend_runs ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.trend_runs FROM anon, authenticated;

COMMIT;

-- Check (read-only)
SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_name IN ('trend_items', 'trend_runs');

-- To keep an item out of future digests for good:
-- UPDATE public.trend_items SET status = 'ignored' WHERE title ILIKE '%…%';
