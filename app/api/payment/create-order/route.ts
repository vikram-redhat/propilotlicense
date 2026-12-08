import { createAuthClient } from '@/lib/supabase-server'
import { createServiceClient } from '@/lib/supabase'
import { setAttempt, startAttempt } from '@/lib/payment-attempts'
import { isPlan, PAYMENTS_PAUSED, PRICES, SUPPORT_EMAIL } from '@/lib/payments'

export async function POST(req: Request) {
  // Also stops a checkout page that was open before the pause (and records who pressed Pay).
  if (PAYMENTS_PAUSED) {
    const { data: { user } } = await (await createAuthClient()).auth.getUser()
    const body = await req.json().catch(() => null) as { plan?: unknown; currency?: unknown } | null
    if (user && isPlan(body?.plan)) {
      await startAttempt(createServiceClient(), { userId: user.id, plan: body.plan, currency: body.currency === 'USD' ? 'USD' : 'INR', provider: 'none', status: 'paused' })
    }
    return Response.json({ error: `Online payment is temporarily unavailable. Email ${SUPPORT_EMAIL} and we'll activate your plan.` }, { status: 503 })
  }
  try {
    const authClient = await createAuthClient()
    const { data: { user } } = await authClient.auth.getUser()
    if (!user) return Response.json({ error: 'Unauthorised' }, { status: 401 })

    const { plan, currency: rawCurrency } = await req.json() as { plan: '30days' | '90days'; currency?: string }
    if (plan !== '30days' && plan !== '90days') {
      return Response.json({ error: 'Invalid plan' }, { status: 400 })
    }

    const currency = rawCurrency === 'USD' ? 'USD' : 'INR' // ponytail: default INR
    const days = plan === '90days' ? 90 : 30

    const amount = PRICES[currency][plan]

    const svc = createServiceClient()
    const attempt = await startAttempt(svc, { userId: user.id, plan, currency, provider: 'razorpay' })

    // Create order via Razorpay REST API
    const credentials = Buffer.from(
      `${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`
    ).toString('base64')

    const razorpayRes = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Basic ${credentials}`,
      },
      body: JSON.stringify({
        amount,
        currency,
        receipt: `order_${Date.now()}`,
        notes: { plan, days: String(days), userId: user.id },
      }),
    }).catch(async e => {
      await setAttempt(svc, { id: attempt }, { status: 'failed', error: `Order request failed: ${e}` })
      throw e
    })

    if (!razorpayRes.ok) {
      const err = await razorpayRes.json().catch(() => null)
      console.error('Razorpay order creation failed:', err)
      const description = err?.error?.description || 'Failed to create order'
      await setAttempt(svc, { id: attempt }, { status: 'failed', error: `Order refused: ${description}` })
      return Response.json({ error: description }, { status: 500 })
    }

    const order = await razorpayRes.json()
    await setAttempt(svc, { id: attempt }, { orderId: order.id })

    return Response.json({
      orderId: order.id,
      amount,
      currency,
      plan,
      days,
    })
  } catch (err: any) {
    console.error('API create-order error:', err)
    return Response.json({ error: err.message || String(err) }, { status: 500 })
  }
}
