'use client'
import { useEffect } from 'react'
import { trackEvent } from '@/lib/analytics'

// GA4 'purchase' for a Stripe payment the server has just confirmed. Once per session id, so a
// reload of the success page doesn't count it again. Plan and value only (no user details).
export default function PurchaseEvent({ sessionId, plan, value, currency }: {
  sessionId: string; plan: string; value: number; currency: string
}) {
  useEffect(() => {
    const key = `purchase_sent_${sessionId}`
    try { if (localStorage.getItem(key)) return; localStorage.setItem(key, '1') } catch { /* storage blocked */ }
    const item = { item_id: plan, item_name: `${plan === '90days' ? '90' : '30'} Day Access`, price: value, quantity: 1 }
    trackEvent('purchase', { transaction_id: sessionId, currency, value, plan, items: [item] })
  }, [sessionId, plan, value, currency])
  return null
}
