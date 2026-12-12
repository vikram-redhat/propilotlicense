import Link from 'next/link'
import { createAuthClient } from '@/lib/supabase-server'
import { createServiceClient } from '@/lib/supabase'
import { hubForExamType } from '@/lib/hub'
import { SUPPORT_EMAIL } from '@/lib/payments'
import { grantFromSession, type GrantResult } from '@/lib/stripe'
import PurchaseEvent from './PurchaseEvent'

// Stripe sends the student back here with ?session_id=… . The plan is granted from the session
// as Stripe reports it (the webhook does the same, whichever comes first). Without a session id
// (Razorpay, which verified before coming here) it just says the plan is active.
export default async function SuccessPage({ searchParams }: { searchParams: Promise<{ session_id?: string }> }) {
  const { session_id: sessionId } = await searchParams
  const supabase = await createAuthClient()
  const { data: { user } } = await supabase.auth.getUser()
  const hub = hubForExamType(user?.user_metadata?.exam_type as string | undefined)

  let result: GrantResult | { status: 'error' } | null = null
  if (sessionId) {
    if (!user) result = { status: 'invalid', reason: 'signed out' }
    else {
      try { result = await grantFromSession(createServiceClient(), sessionId, 'stripe_return', user.id) }
      catch (e) { console.error('[stripe] success page grant failed:', e); result = { status: 'error' } }
    }
  }

  const ok = !result || result.status === 'granted'
  // Signed out on return (another browser, or the session ended): the webhook still grants it.
  const pending = result?.status === 'pending' || (result?.status === 'invalid' && result.reason === 'signed out')
  const title = ok ? 'You’re all set!' : pending ? 'Payment received, confirming…' : 'We couldn’t confirm this payment'
  const text = ok
    ? 'Full access is now active on your account. Time to get studying.'
    : pending
      ? (user
        ? 'Your bank is still confirming the payment. Full access switches on by itself as soon as it does, usually within a few minutes. Refresh this page to check.'
        : 'Sign in with the account you paid from: full access switches on by itself as soon as Stripe confirms the payment.')
      : `If you were charged, email ${SUPPORT_EMAIL} and we’ll activate your plan straight away.`

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center px-6">
      {result?.status === 'granted' && sessionId && (
        <PurchaseEvent sessionId={sessionId} plan={result.plan} value={result.amount / 100} currency={result.currency} />
      )}
      <div className="text-center max-w-sm">
        <div className="text-5xl mb-5">{ok ? '✈️' : pending ? '⏳' : '✉️'}</div>
        <h1 className="text-2xl font-bold text-slate-900 mb-3">{title}</h1>
        <p className="text-slate-500 mb-8 text-sm leading-relaxed">{text}</p>
        {ok ? (
          <Link
            href={hub}
            className="inline-block rounded-xl px-8 py-3 font-semibold text-white text-sm transition-all hover:opacity-90"
            style={{ backgroundColor: 'var(--clr-primary)' }}
          >
            Start practising →
          </Link>
        ) : !pending && (
          <a
            href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent('Payment not confirmed')}`}
            className="inline-block rounded-xl px-8 py-3 font-semibold text-white text-sm transition-all hover:opacity-90"
            style={{ backgroundColor: 'var(--clr-primary)' }}
          >
            Email {SUPPORT_EMAIL}
          </a>
        )}
        <div className="mt-4">
          <Link href="/profile" className="text-xs text-slate-400 hover:text-slate-600 transition-colors">
            View your account →
          </Link>
        </div>
      </div>
    </div>
  )
}
