import { createServiceClient } from '@/lib/supabase'
import { sendOwnerEmail } from '@/lib/email'
import { buildDigest } from '@/lib/trends/digest'

// The weekly trend digest (lib/trends/digest.ts), run by Vercel Cron on Mondays at 01:30 UTC
// (07:00 IST; vercel.json). Same secret as the DGCA notice check: Vercel sends
// "Authorization: Bearer <CRON_SECRET>", and the same header runs it by hand.
// ?dry=1 returns the email it would send, as JSON, without sending or saving anything.
// ?dry=1&replay=1 re-runs the last weekly digest's week: what it sent counts as fresh again.
// ?dry=1&model=0 uses the keyword rules instead of Claude (no API cost).
export const dynamic = 'force-dynamic'
export const maxDuration = 300

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET
  if (!secret) return Response.json({ error: 'CRON_SECRET is not set' }, { status: 500 })
  if (req.headers.get('authorization') !== `Bearer ${secret}`) return Response.json({ error: 'Unauthorized' }, { status: 401 })
  const params = new URL(req.url).searchParams
  const dry = params.get('dry') === '1'
  const replay = dry && params.get('replay') === '1'
  const noModel = dry && params.get('model') === '0'
  const trigger = /vercel-cron/i.test(req.headers.get('user-agent') ?? '') ? 'cron' : 'manual'
  const db = createServiceClient()

  let digest
  try {
    digest = await buildDigest(db, { replay, noModel })
  } catch (e) {
    const error = e instanceof Error ? e.message : String(e)
    if (!dry) {
      await db.from('trend_runs').insert({ trigger, ok: false, error, sources: [] })
      await sendOwnerEmail({ subject: 'ProPilotLicence trends: the digest failed', text: `The weekly trend digest failed: ${error}`, html: `<p>The weekly trend digest failed: ${error.replace(/</g, '&lt;')}</p>` }).catch(() => {})
    }
    return Response.json({ ok: false, error }, { status: 500 })
  }

  const summary = {
    subject: digest.subject, method: digest.method, methodNote: digest.methodNote, sources: digest.sources, failingTwice: digest.failingTwice,
    suggestions: digest.suggestions.length, covered: digest.covered, tables: Object.fromEntries(Object.entries(digest.tables).map(([k, v]) => [k, v.length])),
    official: digest.official.length, news: digest.news.length, gscRange: digest.gscRange,
    back: digest.tables.back.map(t => ({ topic: t.label, was: t.was, now: { week: t.week, position: t.bestPosition }, kinds: t.kinds })),
    gap: digest.tables.gap.map(t => t.label),
  }
  if (dry) return Response.json({ ok: true, dry: true, ...summary, text: digest.text, html: digest.html })

  let emailError: string | null = null
  await sendOwnerEmail({ subject: digest.subject, html: digest.html, text: digest.text }).catch(e => { emailError = String(e?.message ?? e) })
  // Only a sent email marks items as sent; otherwise they come round again next time.
  if (!emailError && digest.rows.length) {
    const now = new Date().toISOString()
    const sent = digest.rows.filter(r => r.status === 'sent').map(r => ({ ...r, sent_at: now }))
    const fresh = digest.rows.filter(r => r.status === 'new')
    if (sent.length) {
      const { error } = await db.from('trend_items').upsert(sent, { onConflict: 'fingerprint' })
      if (error) emailError = `sent, but saving trend_items failed: ${error.message}`
    }
    if (fresh.length) await db.from('trend_items').upsert(fresh, { onConflict: 'fingerprint', ignoreDuplicates: true })
  }
  await db.from('trend_runs').insert({
    trigger, ok: !emailError, error: emailError, sources: digest.sources,
    emailed: emailError ? null : digest.subject, suggestions: digest.suggestions.length,
  })
  return Response.json({ ok: !emailError, emailError, ...summary }, { status: emailError ? 502 : 200 })
}
