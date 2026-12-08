import { createAuthClient } from '@/lib/supabase-server'
import { createServiceClient } from '@/lib/supabase'
import { setAttempt, startAttempt } from '@/lib/payment-attempts'
import { isPlan, PAYMENTS_PAUSED } from '@/lib/payments'

// What only the browser sees of an attempt to pay: the provider's window opened, was closed or
// reported a failure; or, while payment is paused, that a signed-in student pressed "email us".
// It can't mark anything paid (only verify and the webhook do), or touch another student's row.
export async function POST(req: Request) {
  const { data: { user } } = await (await createAuthClient()).auth.getUser()
  if (!user) return new Response(null, { status: 204 }) // logged out: no one to record

  const body = await req.json().catch(() => null) as Record<string, unknown> | null
  const svc = createServiceClient()
  const { status, orderId, provider, plan, currency, error } = body ?? {}

  if (status === 'paused' && PAYMENTS_PAUSED && isPlan(plan)) {
    await startAttempt(svc, { userId: user.id, plan, currency: currency === 'USD' ? 'USD' : 'INR', provider: 'none', status: 'paused' })
  } else if ((status === 'opened' || status === 'dismissed' || status === 'failed') && (provider === 'razorpay' || provider === 'payu') && typeof orderId === 'string') {
    await setAttempt(svc, { provider, orderId, userId: user.id }, { status, error: typeof error === 'string' ? error : undefined })
  } else {
    return Response.json({ error: 'Invalid attempt' }, { status: 400 })
  }
  return new Response(null, { status: 204 })
}
