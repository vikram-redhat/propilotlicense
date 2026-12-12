// The payment switch. true: every Pay button is replaced with "email us" (PaymentPaused) and
// the order/checkout routes refuse. Set it to false, and push, to take payments online.
// Paused 8 Dec 2026 (Razorpay blocked, then closed, the account); back on 12 Dec 2026 with Stripe.
export const PAYMENTS_PAUSED: boolean = false

// Who takes the payment when not paused. 'stripe': Stripe's hosted Checkout page (cards, and UPI
// for INR once Stripe approves it); needs STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET.
// 'razorpay': the old Razorpay window (account closed Dec 2026; kept until Stripe is proven live).
export type PaymentProvider = 'stripe' | 'razorpay'
export const PAYMENT_PROVIDER: PaymentProvider = 'stripe'

export const SUPPORT_EMAIL = 'help@propilotlicence.com'

export type Plan = '30days' | '90days'
export type PayCurrency = 'INR' | 'USD'

export const isPlan = (p: unknown): p is Plan => p === '30days' || p === '90days'
export const planDays = (plan: Plan) => (plan === '90days' ? 90 : 30)
export const planLabel = (plan: Plan) => `${planDays(plan)} Day Access`

// What the server charges, in the smallest currency unit (paise, cents). The pages show the
// same amounts from app/checkout/page.tsx and app/pricing/page.tsx.
export const PRICES: Record<PayCurrency, Record<Plan, number>> = {
  INR: { '30days': 25000, '90days': 59900 },
  USD: { '30days': 300, '90days': 650 },
}

// Whether the live Stripe account offers UPI. Wording only: Checkout shows UPI by itself once
// Stripe approves it (it was 'Ineligible' on 12 Dec 2026, escalated with Stripe). Set true then.
export const STRIPE_UPI: boolean = false

// Shown under the Pay buttons and on /pricing.
export const PAYMENT_NOTE = PAYMENT_PROVIDER === 'stripe'
  ? `Secured by Stripe · ${STRIPE_UPI ? 'UPI · Cards' : 'Cards'}`
  : 'Secured by Razorpay · UPI · Cards · Net banking'
export const PAYMENT_METHODS_TEXT = PAYMENT_PROVIDER === 'stripe'
  ? `Payments processed securely by Stripe: ${STRIPE_UPI ? 'UPI and cards' : 'debit and credit cards'}.`
  : 'Payments processed securely via Razorpay: UPI, cards and net banking.'
