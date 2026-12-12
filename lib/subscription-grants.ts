import type { SupabaseClient } from '@supabase/supabase-js'

// Every time paid access is set, the server records how in subscription_grants
// (scripts/security_fix_roles_and_paid_20261119.sql): a Razorpay or Stripe payment (on return
// to the site, or by webhook) or an admin. Stripe rows need scripts/migrate_stripe_grants_20261212.sql. Students can't write it, or change their own subscription columns.
// A failed log write never blocks the grant itself (the student has paid): it's logged.
export type GrantSource = 'razorpay_verify' | 'razorpay_webhook' | 'stripe_return' | 'stripe_webhook' | 'admin'

export async function recordGrant(svc: SupabaseClient, grant: {
  userId: string
  source: GrantSource
  plan: string | null
  expiresAt: string | null
  tier?: string | null
  razorpayOrderId?: string | null
  razorpayPaymentId?: string | null
  stripeSessionId?: string | null
  stripePaymentIntent?: string | null
  amount?: number | null
  currency?: string | null
  grantedBy?: string | null
}): Promise<void> {
  const row: Record<string, unknown> = {
    user_id: grant.userId,
    source: grant.source,
    tier: grant.tier ?? 'paid',
    plan: grant.plan,
    expires_at: grant.expiresAt,
    razorpay_order_id: grant.razorpayOrderId ?? null,
    razorpay_payment_id: grant.razorpayPaymentId ?? null,
    amount: grant.amount ?? null,
    currency: grant.currency ?? null,
    granted_by: grant.grantedBy ?? null,
  }
  // Stripe columns only on Stripe rows, so the other sources keep working before the migration.
  if (grant.stripeSessionId) Object.assign(row, { stripe_session_id: grant.stripeSessionId, stripe_payment_intent: grant.stripePaymentIntent ?? null })
  const { error } = await svc.from('subscription_grants').upsert(row,
    { onConflict: grant.stripeSessionId ? 'stripe_session_id,source' : 'razorpay_payment_id,source', ignoreDuplicates: true })
  if (error) console.error('[subscription_grants] write failed:', error.message, grant)
}

// The reverse: set the tier back to 'free' on every plan that has run out. The plan and
// expiry stay, so the profile can still say "expired". Run by the cron (api/cron/dgca-notices).
export async function expireLapsedPlans(svc: SupabaseClient): Promise<number> {
  const { data, error } = await svc.from('profiles').update({ subscription_tier: 'free' })
    .eq('subscription_tier', 'paid').lte('subscription_expires_at', new Date().toISOString()).select('id')
  if (error) console.error('[subscriptions] expiring lapsed plans failed:', error.message)
  return data?.length ?? 0
}
