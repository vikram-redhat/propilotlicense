-- 2026-12-13. Run by hand in the Supabase SQL editor.
--
-- DGCA exam sessions and calendars move from lib/data/dgca-exam-sessions.json into Supabase
-- (lib/dgca-sessions.ts), so the notice check can draft a new year's calendar for one-click
-- approval and copy portal dates from the Pariksha banner.
--   dgca_sessions   status 'live' (shown on the site) or 'draft' (awaiting approval)
--                   source 'manual' (seeded or added by hand), 'auto' (the notice check), 'test'
--   dgca_calendars  one row per year and status; calendar_status 'published' or 'not_published'
-- Seeded from the data file (24 sessions, 2 calendars). New tables only; no existing data
-- changes, so no backup needed. Server only (no policies). Until this runs, the site keeps
-- reading the data file.
BEGIN;

CREATE TABLE IF NOT EXISTS public.dgca_sessions (
  id            text PRIMARY KEY,                 -- reg-01-2027, olod-03-2027, fir-12-2027
  type          text NOT NULL CHECK (type IN ('regular', 'olode', 'fir_afir')),
  name          text NOT NULL,
  exam_start    date NOT NULL,
  exam_end      date NOT NULL CHECK (exam_end >= exam_start),
  portal_open   date,
  portal_close  date,
  source        text NOT NULL DEFAULT 'manual' CHECK (source IN ('manual', 'auto', 'test')),
  status        text NOT NULL DEFAULT 'live' CHECK (status IN ('live', 'draft')),
  updated_at    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS dgca_sessions_status ON public.dgca_sessions (status, exam_start);
ALTER TABLE public.dgca_sessions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.dgca_sessions FROM anon, authenticated;

CREATE TABLE IF NOT EXISTS public.dgca_calendars (
  id               bigserial PRIMARY KEY,
  year             integer NOT NULL,
  calendar_status  text NOT NULL CHECK (calendar_status IN ('published', 'not_published')),
  url              text,
  note             text,
  source           text NOT NULL DEFAULT 'manual' CHECK (source IN ('manual', 'auto', 'test')),
  status           text NOT NULL DEFAULT 'live' CHECK (status IN ('live', 'draft')),
  UNIQUE (year, status)
);
ALTER TABLE public.dgca_calendars ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.dgca_calendars FROM anon, authenticated;

INSERT INTO public.dgca_sessions (id, type, name, exam_start, exam_end, portal_open, portal_close, source, status) VALUES
  ('olod-01-2026', 'olode', 'OLODE Session 01 of 2026', '2026-01-21', '2026-01-23', NULL, NULL, 'manual', 'live'),
  ('fir-01-2026', 'fir_afir', 'FIR/AFIR Oral Session 01 of 2026', '2026-01-28', '2026-01-30', NULL, NULL, 'manual', 'live'),
  ('olod-02-2026', 'olode', 'OLODE Session 02 of 2026', '2026-02-04', '2026-02-06', NULL, NULL, 'manual', 'live'),
  ('fir-02-2026', 'fir_afir', 'FIR/AFIR Oral Session 02 of 2026', '2026-02-18', '2026-02-20', NULL, NULL, 'manual', 'live'),
  ('reg-01-2026', 'regular', 'Regular Session 01 of 2026', '2026-03-10', '2026-03-14', NULL, NULL, 'manual', 'live'),
  ('fir-03-2026', 'fir_afir', 'FIR/AFIR Oral Session 03 of 2026', '2026-03-18', '2026-03-20', NULL, NULL, 'manual', 'live'),
  ('olod-03-2026', 'olode', 'OLODE Session 03 of 2026', '2026-04-22', '2026-04-24', NULL, NULL, 'manual', 'live'),
  ('fir-04-2026', 'fir_afir', 'FIR/AFIR Oral Session 04 of 2026', '2026-04-27', '2026-04-29', NULL, NULL, 'manual', 'live'),
  ('fir-05-2026', 'fir_afir', 'FIR/AFIR Oral Session 05 of 2026', '2026-05-13', '2026-05-15', NULL, NULL, 'manual', 'live'),
  ('olod-04-2026', 'olode', 'OLODE Session 04 of 2026', '2026-05-20', '2026-05-22', NULL, NULL, 'manual', 'live'),
  ('reg-02-2026', 'regular', 'Regular Session 02 of 2026', '2026-06-16', '2026-06-20', NULL, NULL, 'manual', 'live'),
  ('fir-06-2026', 'fir_afir', 'FIR/AFIR Oral Session 06 of 2026', '2026-06-22', '2026-06-24', NULL, NULL, 'manual', 'live'),
  ('olod-05-2026', 'olode', 'OLODE Session 05 of 2026', '2026-07-15', '2026-07-17', NULL, NULL, 'manual', 'live'),
  ('fir-07-2026', 'fir_afir', 'FIR/AFIR Oral Session 07 of 2026', '2026-07-20', '2026-07-22', NULL, NULL, 'manual', 'live'),
  ('fir-08-2026', 'fir_afir', 'FIR/AFIR Oral Session 08 of 2026', '2026-08-12', '2026-08-14', NULL, NULL, 'manual', 'live'),
  ('olod-06-2026', 'olode', 'OLODE Session 06 of 2026', '2026-08-19', '2026-08-21', NULL, NULL, 'manual', 'live'),
  ('fir-09-2026', 'fir_afir', 'FIR/AFIR Oral Session 09 of 2026', '2026-09-16', '2026-09-18', NULL, NULL, 'manual', 'live'),
  ('reg-03-2026', 'regular', 'Regular Session 03 of 2026', '2026-09-22', '2026-09-26', NULL, NULL, 'manual', 'live'),
  ('fir-10-2026', 'fir_afir', 'FIR/AFIR Oral Session 10 of 2026', '2026-10-21', '2026-10-23', NULL, NULL, 'manual', 'live'),
  ('olod-07-2026', 'olode', 'OLODE Session 07 of 2026', '2026-10-28', '2026-10-30', NULL, NULL, 'manual', 'live'),
  ('olod-08-2026', 'olode', 'OLODE Session 08 of 2026', '2026-11-18', '2026-11-20', NULL, NULL, 'manual', 'live'),
  ('fir-11-2026', 'fir_afir', 'FIR/AFIR Oral Session 11 of 2026', '2026-11-25', '2026-11-27', '2026-11-04', '2026-11-19', 'manual', 'live'),
  ('reg-04-2026', 'regular', 'Regular Session 04 of 2026', '2026-12-15', '2026-12-19', NULL, NULL, 'manual', 'live'),
  ('fir-12-2026', 'fir_afir', 'FIR/AFIR Oral Session 12 of 2026', '2026-12-21', '2026-12-23', '2026-11-04', '2026-12-15', 'manual', 'live')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.dgca_calendars (year, calendar_status, url, note, source, status) VALUES
  (2026, 'published', 'https://pariksha.dgca.gov.in/PDFViewer.jsp?pdf=027F234C1243D44B5BF5C787082CDCC8', 'DGCA says the dates are tentative and may change for gazetted holidays or festivals.', 'manual', 'live'),
  (2027, 'not_published', NULL, NULL, 'manual', 'live')
ON CONFLICT (year, status) DO NOTHING;

COMMIT;

-- Check (read-only): live and draft counts, and the calendars.
SELECT status, type, count(*) FROM public.dgca_sessions GROUP BY 1, 2 ORDER BY 1, 2;
SELECT year, calendar_status, status FROM public.dgca_calendars ORDER BY year, status;
