import { createAuthClient } from '@/lib/supabase-server'
import { isPlan, PAYMENTS_PAUSED, SUPPORT_EMAIL } from '@/lib/payments'
import { createCheckoutSession } from '@/lib/stripe'

// Starts a Stripe Checkout Session for the signed-in student and returns its URL; the browser
// goes there to pay. The plan and account go into the session's metadata here, on the server.
export async function POST(req: Request) {
  if (PAYMENTS_PAUSED) {
    return Response.json({ error: `Online payment is temporarily unavailable. Email ${SUPPORT_EMAIL} and we'll activate your plan.` }, { status: 503 })
  }
  const authClient = await createAuthClient()
  const { data: { user } } = await authClient.auth.getUser()
  if (!user) return Response.json({ error: 'Unauthorised' }, { status: 401 })

  const { plan, currency: rawCurrency } = await req.json().catch(() => ({})) as { plan?: string; currency?: string }
  if (!isPlan(plan)) return Response.json({ error: 'Invalid plan' }, { status: 400 })
  const currency = rawCurrency === 'USD' ? 'USD' : 'INR'

  try {
    const session = await createCheckoutSession({
      userId: user.id, email: user.email, plan, currency, origin: new URL(req.url).origin,
    })
    if (!session.url) throw new Error('no checkout url')
    return Response.json({ url: session.url })
  } catch (e) {
    console.error('[stripe] checkout session failed:', e)
    return Response.json({ error: `Couldn't start the payment. Please try again, or email ${SUPPORT_EMAIL}.` }, { status: 502 })
  }
}
