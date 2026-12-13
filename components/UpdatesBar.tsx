'use client'
import { useEffect, useState, useSyncExternalStore } from 'react'
import Link from 'next/link'
import { setExamData, todayInIndia, type ResultNotice } from '@/lib/dgca-exams'
import { updatesBarMessage } from '@/lib/dgca-updates'

// One line under the header on every public page (rendered by LandingHeader), saying what's
// current at DGCA: the first rule in lib/dgca-updates.ts that applies today in India. The
// message is worked out again in the browser, so a cached page still shows today's. The
// result notices come from /api/dgca-results (the dgca_results table): until they arrive the
// message is worked out without them, so a new result's message replaces it a moment later.
// Dismissible for the rest of the day (India time) per visitor; the inline script hides it
// before paint for a visitor who dismissed it today. Clicks are cta_click with
// cta_location "updates-bar" and cta_variant the rule number.
const KEY = 'dgcaUpdatesBarDismissed'
const HIDE_ATTR = 'data-updates-bar-dismissed'
const PRE_PAINT = `try{if(localStorage.getItem('${KEY}')===new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata'}).format(new Date()))document.documentElement.setAttribute('${HIDE_ATTR}','')}catch(e){}`

// Today's dismissal, read from localStorage (an external store, so the server render and
// hydration both see "not dismissed"; the pre-paint script hides it before then).
const EVENT = 'dgca-updates-bar-dismissed'
let dismissedWithoutStorage = false
function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange)
  window.addEventListener('storage', onChange)
  return () => { window.removeEventListener(EVENT, onChange); window.removeEventListener('storage', onChange) }
}
function dismissedToday(): boolean {
  if (dismissedWithoutStorage) return true
  try { return localStorage.getItem(KEY) === todayInIndia() } catch { return false }
}

// Fetched once per page load, shared by every bar on the page.
let resultsRequest: Promise<ResultNotice[]> | null = null
function loadResults() {
  resultsRequest ??= fetch('/api/dgca-results')
    .then(r => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
    .catch(() => { resultsRequest = null; return [] })
  return resultsRequest
}

// The live sessions and calendars (Supabase, through /api/dgca-sessions): until they arrive the
// message is worked out from the copy built into the page.
let sessionsRequest: Promise<boolean> | null = null
function loadSessions() {
  sessionsRequest ??= fetch('/api/dgca-sessions')
    .then(r => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
    .then(d => { if (Array.isArray(d?.sessions) && d.sessions.length) setExamData(d); return true })
    .catch(() => { sessionsRequest = null; return false })
  return sessionsRequest
}

export default function UpdatesBar() {
  const [results, setResults] = useState<ResultNotice[]>([])
  const [, setSessionsLoaded] = useState(false)
  useEffect(() => {
    let live = true
    loadResults().then(r => { if (live) setResults(r) })
    loadSessions().then(ok => { if (live && ok) setSessionsLoaded(true) })
    return () => { live = false }
  }, [])
  // Worked out on each render from today's date in India, so a page cached yesterday still
  // shows today's message once it's in the browser.
  const message = updatesBarMessage(todayInIndia(), results)
  const dismissed = useSyncExternalStore(subscribe, dismissedToday, () => false)

  function dismiss() {
    try { localStorage.setItem(KEY, todayInIndia()) } catch { dismissedWithoutStorage = true }
    document.documentElement.setAttribute(HIDE_ATTR, '')
    window.dispatchEvent(new Event(EVENT))
  }

  if (dismissed) return null
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: PRE_PAINT }} />
      <style>{`html[${HIDE_ATTR}] .updates-bar { display: none; }`}</style>
      <div
        className="updates-bar px-5 sm:px-9 lg:px-[60px]"
        style={{ background: 'var(--clr-amber-light)', borderBottom: '1px solid var(--clr-border)', display: 'flex', alignItems: 'center', gap: 12, paddingTop: 8, paddingBottom: 8 }}
      >
        <Link
          href={message.href}
          data-cta="updates-bar"
          data-cta-variant={String(message.rule)}
          suppressHydrationWarning
          style={{ flex: 1, minWidth: 0, fontSize: 14, lineHeight: 1.45, fontWeight: 600, color: 'var(--clr-text)', textDecoration: 'none' }}
        >
          {message.text}
        </Link>
        <button
          onClick={dismiss}
          aria-label="Dismiss for today"
          title="Dismiss for today"
          style={{ flexShrink: 0, width: 28, height: 28, borderRadius: 6, border: 'none', background: 'transparent', color: 'var(--clr-text-med)', cursor: 'pointer', fontSize: 18, lineHeight: 1 }}
        >
          ×
        </button>
      </div>
    </>
  )
}
