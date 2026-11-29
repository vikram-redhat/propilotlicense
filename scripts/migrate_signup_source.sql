-- 2026-11-29. Run by hand in the Supabase SQL editor.
--
-- Where each signup came from, written once by the auth callback at the first confirmed
-- sign-in (lib/signup-source.ts):
--   signup_landing_page  the first page of the visit (path)
--   signup_next          the destination the signup carried (next=)
--   signup_method        'google' or 'email'
-- Students can't write them: profiles UPDATE is granted only on the setup columns
-- (scripts/security_fix_roles_and_paid_20261119.sql).
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS signup_landing_page text,
  ADD COLUMN IF NOT EXISTS signup_next text,
  ADD COLUMN IF NOT EXISTS signup_method text;

-- Check (read-only): the three columns.
SELECT column_name, data_type FROM information_schema.columns
WHERE table_schema = 'public' AND table_name = 'profiles' AND column_name LIKE 'signup_%';
