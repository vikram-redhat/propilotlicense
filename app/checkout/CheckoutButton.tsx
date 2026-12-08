'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { trackEvent } from '@/lib/analytics'

declare global {
  interface Window {
    Razorpay: new (options: RazorpayOptions) => RazorpayInstance
  }
}

interface RazorpayOptions {
  key: string
  amount: string
  currency: string
  name: string
  description: string
  order_id: string
  handler: (response: {
    razorpay_payment_id: string
    razorpay_order_id: string
    razorpay_signature: string
  }) => void
  prefill?: { name?: string; email?: string; contact?: string }
  notes?: Record<string, string>
  theme?: { color?: string }
  modal?: { ondismiss?: () => void }
}

interface RazorpayInstance {
  open: () => void
  on: (event: string, handler: (response: RazorpayErrorResponse) => void) => void
}

interface RazorpayErrorResponse {
  error: {
    code: string
    description: string
    source: string
    step: string
    reason: string
    metadata: { order_id?: string; payment_id?: string }
  }
}

// The layout loads checkout.js lazily, so an early click can beat it, and an ad blocker can stop
// it. Make sure it's there before creating an order.
async function loadRazorpay(): Promise<void> {
  if (window.Razorpay) return
  await new Promise<void>(resolve => {
    const script = document.createElement('script')
    script.src = 'https://checkout.razorpay.com/v1/checkout.js'
    script.onload = script.onerror = () => resolve()
    document.head.appendChild(script)
  })
  if (!window.Razorpay) throw new Error('The payment window couldn’t load. Turn off any ad blocker for this site and try again, or email help@propilotlicence.com.')
}

// Record what the payment window did (payment_attempts). Best effort: never in the way.
function reportAttempt(orderId: string, status: 'opened' | 'dismissed' | 'failed', error?: string) {
  fetch('/api/payment/attempt', {
    method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ provider: 'razorpay', orderId, status, error }),
  }).catch(() => {})
}

export default function CheckoutButton({
  plan,
  amount,
  currency = 'INR',
  amountDisplay,
}: {
  plan: '30days' | '90days'
  amount: number
  currency?: 'INR' | 'USD'
  amountDisplay?: string
}) {
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  const label = amountDisplay ?? `₹${amount}`

  async function handlePay() {
    setLoading(true)

    // Ensure user is signed in before payment
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      router.push(`/login?next=/checkout?plan=${plan}`)
      return
    }

    try {
      await loadRazorpay()

      // 1. Create order on server
      const orderRes = await fetch('/api/payment/create-order', {
        method: 'POST',
        body: JSON.stringify({ plan, currency }),
        headers: { 'Content-Type': 'application/json' },
      })

      if (!orderRes.ok) {
        let errorMessage = 'Failed to create order'
        try {
          const errBody = await orderRes.json()
          if (errBody?.error) errorMessage = errBody.error
        } catch (_) {}
        throw new Error(errorMessage)
      }

      const { orderId } = await orderRes.json()

      // GA4 ecommerce: plan and value only (no user details).
      const item = { item_id: plan, item_name: `${plan === '90days' ? '90' : '30'} Day Access`, price: amount, quantity: 1 }
      trackEvent('begin_checkout', { currency, value: amount, plan, items: [item] })

      // 2. Open Razorpay checkout modal
      const options: RazorpayOptions = {
        key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID!,
        amount: String(amount * 100),
        currency,
        name: 'ProPilotLicence',
        description: `${plan === '90days' ? '90' : '30'} Day Access`,
        order_id: orderId,
        handler: async (response) => {
          // 3. Verify payment on server
          const verifyRes = await fetch('/api/payment/verify', {
            method: 'POST',
            body: JSON.stringify({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            }),
            headers: { 'Content-Type': 'application/json' },
          })

          if (verifyRes.ok) {
            trackEvent('purchase', { transaction_id: orderId, currency, value: amount, plan, items: [item] })
            router.push('/checkout/success')
          } else {
            alert('Payment verification failed. Please contact support.')
            setLoading(false)
          }
        },
        prefill: {
          email: user.email ?? '',
        },
        notes: {
          plan,
          userId: user.id,
        },
        theme: {
          color: 'var(--clr-primary)',
        },
        modal: {
          ondismiss: () => {
            reportAttempt(orderId, 'dismissed')
            setLoading(false)
          },
        },
      }

      const rzp = new window.Razorpay(options)

      rzp.on('payment.failed', (response: RazorpayErrorResponse) => {
        console.error('Payment failed:', response.error)
        reportAttempt(orderId, 'failed', `${response.error.reason}: ${response.error.description}`)
        alert(`Payment failed: ${response.error.description}`)
        setLoading(false)
      })

      rzp.open()
      reportAttempt(orderId, 'opened')
    } catch (err: any) {
      console.error('Checkout error:', err)
      alert(err.message || 'Something went wrong. Please try again.')
      setLoading(false)
    }
  }

  return (
    <button
      onClick={handlePay}
      disabled={loading}
      className="w-full rounded-xl py-3.5 font-semibold text-white text-sm transition-all disabled:opacity-60 hover:opacity-90"
      style={{ backgroundColor: 'var(--clr-primary)' }}
    >
      {loading ? 'Processing…' : `Pay ${label} →`}
    </button>
  )
}
