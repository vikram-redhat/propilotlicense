'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { referrerPath, trackEvent } from '@/lib/analytics'
import { FREE_DAILY_ERROR, FREE_TIER_LINE } from '@/lib/subscription'

// Starts a 10-question practice session in one subject (the free daily session for a free
// account) and goes straight into it. One start request per visit, shared at module level, as
// in app/practice/new-rules/StartNewRulesSession.tsx (the component can mount twice).
const starts = new Map<string, Promise<{ ok: boolean; data: Record<string, unknown> }>>()
const trackedVisits = new Set<string>()

export default function StartSubjectSession({ licence, visit, subjectId, subjectCode, subjectName }: {
  licence: string; visit: string; subjectId: string; subjectCode: string; subjectName: string
}) {
  const router = useRouter()
  const [problem, setProblem] = useState<'daily' | 'error' | null>(null)

  useEffect(() => {
    let live = true
    if (!starts.has(visit)) starts.set(visit, fetch('/api/session/start', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ subjectId, licenceType: licence.toUpperCase(), scope: 'combined', mode: 'practice', difficulty: 'all', questionCount: 10 }),
    }).then(async res => ({ ok: res.ok, data: await res.json().catch(() => ({})) })))
    starts.get(visit)!
      .then(({ ok, data }) => {
        if (!live) return
        if (ok && data.sessionId) {
          if (!trackedVisits.has(visit)) {
            trackedVisits.add(visit)
            trackEvent('practice_start', { licence, subject: subjectCode, mode: 'practice', scope: 'sample_questions', source_page: referrerPath() })
          }
          router.replace(`/session/${data.sessionId}`)
        } else setProblem(data.error === FREE_DAILY_ERROR ? 'daily' : 'error')
      })
      .catch(() => { if (live) setProblem('error') })
    return () => { live = false }
  }, [licence, router, visit, subjectId, subjectCode])

  const box: React.CSSProperties = { maxWidth: 460, margin: '96px auto', padding: '28px 24px', textAlign: 'center', background: 'var(--clr-surface)', border: '1px solid var(--clr-border)', borderRadius: 14 }
  const primary: React.CSSProperties = { display: 'inline-block', background: 'var(--clr-primary)', color: '#fff', fontWeight: 600, fontSize: 14, padding: '10px 20px', borderRadius: 8, textDecoration: 'none' }
  const secondary: React.CSSProperties = { display: 'inline-block', color: 'var(--clr-primary)', fontWeight: 600, fontSize: 14, padding: '10px 12px', textDecoration: 'none' }
  return (
    <div style={{ minHeight: '100vh', background: 'var(--clr-surf-alt)', padding: '0 16px' }}>
      <div style={box}>
        {!problem && <p style={{ fontSize: 15, color: 'var(--clr-text-med)' }}>Starting your {subjectName} practice…</p>}
        {problem === 'daily' && (
          <>
            <h1 style={{ fontFamily: 'var(--font-outfit),sans-serif', fontSize: 20, fontWeight: 700, color: 'var(--clr-text)', marginBottom: 8 }}>You&apos;ve used today&apos;s free session</h1>
            <p style={{ fontSize: 14, color: 'var(--clr-text-med)', lineHeight: 1.6, marginBottom: 20 }}>With a free account you get {FREE_TIER_LINE} Come back tomorrow, or upgrade to practise without limits.</p>
            <Link href="/pricing" data-cta="sample-upgrade" style={primary}>See plans</Link>
            <Link href={`/${licence}/${subjectId}`} style={secondary}>{subjectName}</Link>
          </>
        )}
        {problem === 'error' && (
          <>
            <p style={{ fontSize: 14, color: 'var(--clr-text-med)', lineHeight: 1.6, marginBottom: 20 }}>We couldn&apos;t start the practice session. Please try again from {subjectName}.</p>
            <Link href={`/${licence}/${subjectId}`} style={primary}>Go to {subjectName}</Link>
          </>
        )}
      </div>
    </div>
  )
}
