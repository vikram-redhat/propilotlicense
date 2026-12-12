import { createServiceClient } from '@/lib/supabase'
import { grantFromSession, verifyStripeSignature } from '@/lib/stripe'

// Stripe tells us here when a Checkout Session is paid, including when the student never comes
// back to the success page, and when a UPI payment confirms after the page has closed
// (checkout.session.async_payment_succeeded). Endpoint: /api/payment/stripe/webhook, events
// checkout.session.completed and checkout.session.async_payment_succeeded.
export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET
  if (!secret) {
    console.error('STRIPE_WEBHOOK_SECRET is not set')
    return new Response('Webhook not configured', { status: 500 })
  }
  const body = await req.text()
  if (!verifyStripeSignature(body, req.headers.get('stripe-signature'), secret)) {
    return new Response('Invalid signature', { status: 400 })
  }

  let event: { type: string; data: { object: { id: string; object: string } } }
  try { event = JSON.parse(body) } catch { return new Response('Invalid JSON', { status: 400 }) }

  if (event.type === 'checkout.session.completed' || event.type === 'checkout.session.async_payment_succeeded') {
    try {
      // The session is read back from Stripe, not trusted from the event body.
      const result = await grantFromSession(createServiceClient(), event.data.object.id, 'stripe_webhook')
      if (result.status === 'invalid') console.error('[stripe] webhook: not granted:', event.data.object.id, result.reason)
    } catch (e) {
      console.error('[stripe] webhook grant failed:', e)
      return new Response('Grant failed', { status: 500 }) // Stripe retries
    }
  }
  return new Response('OK', { status: 200 })
}
