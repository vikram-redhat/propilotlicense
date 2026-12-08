'use client'
import { getRegion } from '@/lib/detect-region'
import { SUPPORT_EMAIL } from '@/lib/payments'

// Shown instead of a Pay button while PAYMENTS_PAUSED (lib/payments.ts). The whole box is the
// email link, so any tap on it counts: cta_location "payment-paused", cta_variant the plan. A signed-in student's
// tap is also recorded in payment_attempts, with status 'paused'.
export default function PaymentPaused({ plan }: { plan: '30days' | '90days' }) {
  const subject = encodeURIComponent(`Activate my ${plan === '90days' ? '90' : '30'}-day plan`)
  return (
    <a
      href={`mailto:${SUPPORT_EMAIL}?subject=${subject}`}
      data-cta="payment-paused"
      onClick={() => {
        fetch('/api/payment/attempt', {
          method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: 'paused', plan, currency: getRegion() === 'IN' ? 'INR' : 'USD' }),
        }).catch(() => {})
      }}
      data-cta-variant={plan}
      className="block text-center rounded-xl px-4 py-3 text-sm bg-amber-50 border border-amber-200 text-amber-800 hover:bg-amber-100 transition-colors"
      style={{ textDecoration: 'none' }}
    >
      Online payment is temporarily unavailable. Email{' '}
      <span className="font-semibold underline" style={{ overflowWrap: 'anywhere' }}>{SUPPORT_EMAIL}</span>{' '}
      and we&apos;ll activate your plan.
    </a>
  )
}
