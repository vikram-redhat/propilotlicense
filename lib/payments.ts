// The payment switch. true: every Pay button is replaced with "email us" (PaymentPaused) and
// create-order refuses. Set it to false, and push, when Razorpay works again.
// Paused 8 Dec 2026: Razorpay blocked the merchant account.
export const PAYMENTS_PAUSED: boolean = true

export const SUPPORT_EMAIL = 'help@propilotlicence.com'

export type Plan = '30days' | '90days'
export type Currency = 'INR' | 'USD'
export const isPlan = (v: unknown): v is Plan => v === '30days' || v === '90days'

// Smallest currency unit: paise for INR, cents for USD.
export const PRICES: Record<Currency, Record<Plan, number>> = {
  INR: { '30days': 25000, '90days': 59900 },
  USD: { '30days': 300, '90days': 650 },
}
