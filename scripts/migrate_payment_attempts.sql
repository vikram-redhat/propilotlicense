-- 2026-12-09. Run by hand in the Supabase SQL editor.
--
-- One row per attempt to pay, with any provider (lib/payment-attempts.ts):
--   provider           'razorpay', 'payu', ..., or 'none' (payment was paused)
--   provider_order_id  Razorpay's order id; for PayU, our txnid
--   amount             smallest currency unit (paise, cents)
--   status             created    the attempt started; no payment window yet
--                      opened     the provider's payment window (or page) opened
--                      dismissed  the student closed it without paying
--                      failed     the order, the payment or our check of it failed (see error)
--                      paid       paid and access given. Never changes after this.
--                      paused     payment was paused and they pressed "email us"
-- Only the server (service role) reads or writes it: RLS on, no policies.
BEGIN;

CREATE TABLE IF NOT EXISTS public.payment_attempts (
  id                  bigserial PRIMARY KEY,
  user_id             uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  plan                text NOT NULL,
  currency            text NOT NULL,
  amount              integer NOT NULL,
  provider            text NOT NULL,
  provider_order_id   text,
  provider_payment_id text,
  status              text NOT NULL DEFAULT 'created'
                      CHECK (status IN ('created', 'opened', 'dismissed', 'failed', 'paid', 'paused')),
  error               text,
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now(),
  UNIQUE (provider, provider_order_id)
);
CREATE INDEX IF NOT EXISTS payment_attempts_created ON public.payment_attempts (created_at DESC);
CREATE INDEX IF NOT EXISTS payment_attempts_user ON public.payment_attempts (user_id, created_at DESC);

ALTER TABLE public.payment_attempts ENABLE ROW LEVEL SECURITY;  -- no policies: server only
REVOKE ALL ON public.payment_attempts FROM anon, authenticated;

COMMIT;

-- Check (read-only): the table, empty.
SELECT count(*) FROM public.payment_attempts;

-- Later, who tried to pay and couldn't:
-- SELECT a.created_at AT TIME ZONE 'Asia/Kolkata' AS ist, p.email, a.plan, a.currency, a.amount / 100.0 AS amount, a.provider, a.status, a.error
--   FROM public.payment_attempts a LEFT JOIN public.profiles p ON p.id = a.user_id
--  WHERE a.status <> 'paid' ORDER BY a.created_at DESC;
