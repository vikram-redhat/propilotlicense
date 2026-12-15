-- 2026-12-16. Run by hand in the Supabase SQL editor.
--
-- Supabase's security advisor (rls_disabled_in_public): three public tables had Row-Level
-- Security off, so anyone with the anon key (it's in the site's JavaScript) could read, change
-- or delete them:
--   pdf_chunks                          the books' extracted text (1,268 rows)
--   backup_hp_citations_20261116        a backup from 16 Nov (141 rows)
--   backup_rk_bali_chapters_20261116    a backup from 16 Nov (22 rows)
-- RLS on with no policies, as for the other server-only tables: only the service role (the
-- server) reaches them. The admin book page now goes through /api/admin/pdf-chunks.
-- No data changes, so no backup needed.
BEGIN;

ALTER TABLE public.pdf_chunks ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.pdf_chunks FROM anon, authenticated;

ALTER TABLE public.backup_hp_citations_20261116 ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.backup_hp_citations_20261116 FROM anon, authenticated;

ALTER TABLE public.backup_rk_bali_chapters_20261116 ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.backup_rk_bali_chapters_20261116 FROM anon, authenticated;

COMMIT;

-- Check: every public table should show rowsecurity = true.
SELECT tablename, rowsecurity FROM pg_tables WHERE schemaname = 'public' ORDER BY rowsecurity, tablename;
