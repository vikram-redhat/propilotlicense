import crypto from 'crypto'
import type { SupabaseClient } from '@supabase/supabase-js'
import { isPlan, planDays, planLabel, PRICES, type PayCurrency, type Plan } from '@/lib/payments'
import { recordGrant, type GrantSource } from '@/lib/subscription-grants'

// Stripe over its REST API (form-encoded), server only: STRIPE_SECRET_KEY never reaches the
// browser. Students pay on Stripe's hosted Checkout page. Paid access is granted from the
// Checkout Session as Stripe reports it (amount, currency, status, and the plan and account the
// server wrote into its metadata), never from anything the browser sends.

type Params = { [key: string]: string | number | boolean | undefined | Params | Params[] }

// { a: { b: 1 }, c: [{ d: 2 }] } → a[b]=1&c[0][d]=2
function encode(params: Params, prefix = '', out = new URLSearchParams()): URLSearchParams {
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined) continue
    const key = prefix ? `${prefix}[${k}]` : k
    if (Array.isArray(v)) v.forEach((item, i) => encode(item, `${key}[${i}]`, out))
    else if (typeof v === 'object') encode(v, key, out)
    else out.append(key, String(v))
  }
  return out
}

async function stripe<T>(path: string, params?: Params): Promise<T> {
  const key = process.env.STRIPE_SECRET_KEY
  if (!key) throw new Error('STRIPE_SECRET_KEY is not set')
  const res = await fetch(`https://api.stripe.com/v1/${path}`, {
    method: params ? 'POST' : 'GET',
    headers: { Authorization: `Bearer ${key}`, ...(params ? { 'Content-Type': 'application/x-www-form-urlencoded' } : {}) },
    body: params ? encode(params) : undefined,
    cache: 'no-store',
  })
  const body = await res.json()
  if (!res.ok) throw new Error(`Stripe ${path}: ${body?.error?.message ?? `HTTP ${res.status}`}`)
  return body as T
}

export type CheckoutSession = {
  id: string
  url: string | null
  status: 'open' | 'complete' | 'expired'
  payment_status: 'paid' | 'unpaid' | 'no_payment_required'
  amount_total: number | null
  currency: string | null
  client_reference_id: string | null
  payment_intent: string | null
  metadata: { plan?: string; userId?: string; currency?: string } | null
}

export async function createCheckoutSession(o: {
  userId: string; email?: string | null; plan: Plan; currency: PayCurrency; origin: string
}): Promise<CheckoutSession> {
  const meta = { plan: o.plan, userId: o.userId, currency: o.currency }
  return stripe<CheckoutSession>('checkout/sessions', {
    mode: 'payment',
    // The live account has Managed Payments (Stripe as merchant of record) on by default, which
    // refuses products without a tax code. We sell as ourselves, with no Stripe Tax.
    managed_payments: { enabled: false },
    // No payment_method_types: Checkout shows the methods switched on in the Dashboard that
    // suit the currency (UPI for INR once Stripe approves it).
    line_items: [{
      quantity: 1,
      price_data: {
        currency: o.currency.toLowerCase(),
        unit_amount: PRICES[o.currency][o.plan],
        product_data: { name: `ProPilotLicence: ${planLabel(o.plan)}`, description: `Full access for ${planDays(o.plan)} days. One-time payment, no auto-renewal.` },
      },
    }],
    client_reference_id: o.userId,
    customer_email: o.email ?? undefined,
    metadata: meta,
    payment_intent_data: { metadata: meta, description: `ProPilotLicence ${planLabel(o.plan)}` },
    submit_type: 'pay',
    locale: 'auto',
    success_url: `${o.origin}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${o.origin}/checkout?plan=${o.plan}`,
  })
}

export type GrantResult =
  | { status: 'granted'; plan: Plan; expiresAt: string; amount: number; currency: string }
  | { status: 'pending' }   // e.g. a UPI payment still being confirmed
  | { status: 'invalid'; reason: string }

// Grant the plan a Checkout Session paid for. Safe to call twice (the success page and the
// webhook both do): both set the same expiry from the same moment, give or take seconds, and the
// grant log keeps one row per session and source.
export async function grantFromSession(svc: SupabaseClient, sessionId: string, source: GrantSource,
  expectUserId?: string): Promise<GrantResult> {
  if (!/^cs_(test|live)_[A-Za-z0-9]+$/.test(sessionId)) return { status: 'invalid', reason: 'bad session id' }
  const s = await stripe<CheckoutSession>(`checkout/sessions/${sessionId}`)

  const plan = s.metadata?.plan
  const userId = s.metadata?.userId
  const currency = s.metadata?.currency as PayCurrency | undefined
  if (!isPlan(plan) || !userId || userId !== s.client_reference_id || (currency !== 'INR' && currency !== 'USD')) {
    return { status: 'invalid', reason: 'session metadata' }
  }
  if (expectUserId && expectUserId !== userId) return { status: 'invalid', reason: 'another account' }
  if (s.payment_status !== 'paid') return { status: 'pending' }
  if (s.amount_total !== PRICES[currency][plan] || s.currency !== currency.toLowerCase()) {
    console.error('[stripe] amount mismatch', { sessionId, amount: s.amount_total, currency: s.currency })
    return { status: 'invalid', reason: 'amount' }
  }

  const expiresAt = new Date()
  expiresAt.setDate(expiresAt.getDate() + planDays(plan))
  const { error } = await svc.from('profiles').update({
    subscription_tier: 'paid', subscription_plan: plan, subscription_expires_at: expiresAt.toISOString(),
  }).eq('id', userId)
  if (error) throw new Error(`profile update failed: ${error.message}`)

  await recordGrant(svc, {
    userId, source, plan, expiresAt: expiresAt.toISOString(),
    stripeSessionId: s.id, stripePaymentIntent: s.payment_intent, amount: s.amount_total, currency: currency,
  })
  return { status: 'granted', plan, expiresAt: expiresAt.toISOString(), amount: s.amount_total, currency }
}

// Stripe-Signature: t=<unix>,v1=<hex HMAC-SHA256 of "<t>.<body>">. Rejects anything older than
// five minutes, so a captured request can't be replayed later.
export function verifyStripeSignature(body: string, header: string | null, secret: string, toleranceSec = 300): boolean {
  if (!header) return false
  const parts = header.split(',').map(p => p.split('=') as [string, string])
  const t = parts.find(([k]) => k === 't')?.[1]
  const sigs = parts.filter(([k]) => k === 'v1').map(([, v]) => v)
  if (!t || !sigs.length || Math.abs(Date.now() / 1000 - Number(t)) > toleranceSec) return false
  const expected = crypto.createHmac('sha256', secret).update(`${t}.${body}`).digest('hex')
  return sigs.some(s => s.length === expected.length && crypto.timingSafeEqual(Buffer.from(s), Buffer.from(expected)))
}
