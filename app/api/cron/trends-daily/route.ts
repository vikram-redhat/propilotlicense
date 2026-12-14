import { createServiceClient } from '@/lib/supabase'
import { runTrends, type Trend } from '@/lib/trends/google-trends'

// Google Trends' "Trending now" feed for India (lib/trends/google-trends.ts), run by Vercel Cron
// twice a day (vercel.json): stores matching searches for Monday's digest and emails urgent
// ones the same day. Logged in trend_runs with trigger 'daily' (the weekly digest counts these
// runs). Same secret as the other crons.
// ?dry=1 fetches and matches without saving or sending. ?test=<title> runs on one made-up trend
// with that title instead of the feed (with ?dry=1, or it's stored and emailed like a real one).
export const dynamic = 'force-dynamic'
export const maxDuration = 30

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET
  if (!secret) return Response.json({ error: 'CRON_SECRET is not set' }, { status: 500 })
  if (req.headers.get('authorization') !== `Bearer ${secret}`) return Response.json({ error: 'Unauthorized' }, { status: 401 })
  const q = new URL(req.url).searchParams
  const dry = q.get('dry') === '1'
  const test = q.get('test')
  const feed: Trend[] | undefined = test ? [{ title: test, traffic: null, publishedAt: new Date().toISOString(), news: [] }] : undefined
  const trigger = /vercel-cron/i.test(req.headers.get('user-agent') ?? '') ? 'daily' : 'daily-manual'
  const db = createServiceClient()
  const source = { name: 'Google Trends: Trending now (India)', ok: true, fetched: 0, error: null as string | null, blocked: [] as string[] }
  try {
    const r = await runTrends(db, { dry, feed })
    source.fetched = r.fetched
    if (!dry && !test) await db.from('trend_runs').insert({ trigger, ok: !r.emailError, error: r.emailError, sources: [{ ...source, matched: r.matched.length, stored: r.stored }], emailed: r.emailed ? 'urgent trends' : null, suggestions: 0 })
    return Response.json({ ok: !r.emailError, dry, fetched: r.fetched, matched: r.matched.map(t => t.title), stored: r.stored, urgent: r.urgent.map(t => t.title), emailed: r.emailed, emailError: r.emailError }, { status: r.emailError ? 502 : 200 })
  } catch (e) {
    const error = e instanceof Error ? (e.name === 'TimeoutError' ? 'timed out' : e.message) : String(e)
    if (!dry && !test) await db.from('trend_runs').insert({ trigger, ok: false, error, sources: [{ ...source, ok: false, error, blocked: ['https://trends.google.com/trending/rss?geo=IN'] }], suggestions: 0 })
    return Response.json({ ok: false, error }, { status: 500 })
  }
}
