import type { SupabaseClient } from '@supabase/supabase-js'
import { PRICES, type Currency, type Plan } from '@/lib/payments'

// The payment_attempts table (scripts/migrate_payment_attempts.sql): one row per attempt to pay,
// whatever the provider, so we can always see who tried and couldn't. Server only.
//
// A provider's flow (Razorpay now; PayU would be the same with provider 'payu' and our txnid as
// the order id):
//   1. startAttempt before asking the provider for an order (so a refused order is recorded too)
//   2. setAttempt by row id: the provider's order id, or 'failed'
//   3. setAttempt by order id: 'opened' / 'dismissed' / 'failed' as the window reports them
//      (/api/payment/attempt), 'paid' / 'failed' from our own check or the provider's webhook
// Nothing here throws: a logging problem must never stop a payment.
export type Provider = 'razorpay' | 'payu' | 'none'
export type AttemptStatus = 'created' | 'opened' | 'dismissed' | 'failed' | 'paid' | 'paused'

// The statuses each one may replace. 'paid' replaces any (a failed payment can be retried in
// the same window) and is never replaced; closing the window after a failure stays 'failed'.
const REPLACES: Partial<Record<AttemptStatus, AttemptStatus[]>> = {
  opened: ['created'],
  dismissed: ['created', 'opened'],
  failed: ['created', 'opened', 'dismissed', 'failed'],
  paid: ['created', 'opened', 'dismissed', 'failed'],
}

export async function startAttempt(svc: SupabaseClient, a: {
  userId: string; plan: Plan; currency: Currency; provider: Provider; status?: 'created' | 'paused'
}): Promise<number | null> {
  try {
    const { data, error } = await svc.from('payment_attempts').insert({
      user_id: a.userId, plan: a.plan, currency: a.currency, amount: PRICES[a.currency][a.plan],
      provider: a.provider, status: a.status ?? 'created',
    }).select('id').single()
    if (error) throw new Error(error.message)
    return (data as { id: number }).id
  } catch (e) {
    console.error('[payment_attempts] insert failed:', e)
    return null
  }
}

// Which attempt: its row id, or the provider's order id (with userId, only that user's own).
type Which = { id: number | null } | { provider: Provider; orderId: string; userId?: string }

export async function setAttempt(svc: SupabaseClient, which: Which, change: {
  status?: Exclude<AttemptStatus, 'created' | 'paused'>; orderId?: string; paymentId?: string; error?: string
}): Promise<void> {
  if ('id' in which && which.id === null) return // startAttempt couldn't write it
  try {
    let q = svc.from('payment_attempts').update({
      updated_at: new Date().toISOString(),
      ...(change.status ? { status: change.status } : {}),
      ...(change.status === 'paid' ? { error: null } : change.error ? { error: change.error.slice(0, 500) } : {}),
      ...(change.orderId ? { provider_order_id: change.orderId } : {}),
      ...(change.paymentId ? { provider_payment_id: change.paymentId } : {}),
    })
    q = 'id' in which ? q.eq('id', which.id) : q.eq('provider', which.provider).eq('provider_order_id', which.orderId)
    if ('userId' in which && which.userId) q = q.eq('user_id', which.userId)
    if (change.status) q = q.in('status', REPLACES[change.status] ?? [])
    const { error } = await q
    if (error) throw new Error(error.message)
  } catch (e) {
    console.error('[payment_attempts] update failed:', e)
  }
}
