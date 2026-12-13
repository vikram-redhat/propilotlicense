'use client'
import { useEffect } from 'react'
import { trackEvent } from '@/lib/analytics'

// GA4 sample_answer_reveal when a "Show answer" <details> on a sample-question page opens,
// with the subject and the question's position (data-sample-subject, data-sample-position).
// Once per question per page view. `toggle` doesn't bubble, so it's caught on the way down.
export default function SampleRevealTracker() {
  useEffect(() => {
    const seen = new Set<string>()
    function onToggle(e: Event) {
      const d = e.target as HTMLDetailsElement | null
      if (!d || d.tagName !== 'DETAILS' || !d.open || !d.dataset.sampleSubject) return
      const key = `${d.dataset.sampleSubject}:${d.dataset.samplePosition}`
      if (seen.has(key)) return
      seen.add(key)
      trackEvent('sample_answer_reveal', { subject: d.dataset.sampleSubject, position: Number(d.dataset.samplePosition) })
    }
    document.addEventListener('toggle', onToggle, true)
    return () => document.removeEventListener('toggle', onToggle, true)
  }, [])
  return null
}
