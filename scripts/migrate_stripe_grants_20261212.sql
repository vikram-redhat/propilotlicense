-- 2026-12-12. Run by hand in the Supabase SQL editor.
--
-- Stripe payments in the grant log (lib/subscription-grants.ts): two new sources and the Stripe
-- ids. Until this runs, Stripe payments still give the plan; only the log row fails (logged).
-- Adds columns and widens a check; changes no existing rows, so no backup needed.
BEGIN;

ALTER TABLE public.subscription_grants
  ADD COLUMN IF NOT EXISTS stripe_session_id text,
  ADD COLUMN IF NOT EXISTS stripe_payment_intent text;

ALTER TABLE public.subscription_grants DROP CONSTRAINT IF EXISTS subscription_grants_source_check;
ALTER TABLE public.subscription_grants ADD CONSTRAINT subscription_grants_source_check
  CHECK (source IN ('razorpay_verify', 'razorpay_webhook', 'stripe_return', 'stripe_webhook', 'admin'));

-- One row per Checkout Session and source (the success page and the webhook both record).
CREATE UNIQUE INDEX IF NOT EXISTS subscription_grants_stripe_session
  ON public.subscription_grants (stripe_session_id, source);

COMMIT;

-- Check (read-only): the new columns and the check.
SELECT column_name FROM information_schema.columns
WHERE table_schema = 'public' AND table_name = 'subscription_grants' AND column_name LIKE 'stripe_%';
SELECT pg_get_constraintdef(oid) FROM pg_constraint WHERE conname = 'subscription_grants_source_check';
