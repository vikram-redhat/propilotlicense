import { revalidatePath } from 'next/cache'
import { sendOwnerEmail } from '@/lib/email'
import { pingIndexNow } from '@/lib/indexnow'
import { isNiyamInForce, NIYAM_IN_FORCE_AT } from '@/lib/niyam'

// The day the Bharatiya Vayuyan Niyam comes into force (lib/niyam.ts). Vercel Cron runs this at
// 18:35 UTC on 31 December = 00:05 IST on 1 January (vercel.json). It refreshes the pages whose
// wording switches, so none waits for its hourly refresh (the guides render per request and
// switch on their own at 00:00); the sitemap then gives them lastmod 2027-01-01. It pings
// IndexNow for the Niyam and Adhiniyam guides, /dgca-updates and the arts/commerce guide, and
// emails a one-line confirmation.
//
// Same secret as the other cron jobs. ?test=1 is a test run: it acts as if it were 00:01 IST on
// 1 January 2027 (refreshes the pages, which still show today's wording, and sends the email
// marked as a test) but doesn't ping IndexNow.
export const dynamic = 'force-dynamic'
export const maxDuration = 60

const SITE = 'https://www.propilotlicence.com'
const PAGES = [
  '/guides/dgca-exam-guides/bharatiya-vayuyan-niyam-2026',
  '/guides/dgca-exam-guides/bharatiya-vayuyan-adhiniyam-2024',
  '/guides/become-a-pilot/arts-commerce-to-pilot',
  '/guides/dgca-exam-guides/dgca-cpl-books',
  '/guides',
  '/dgca-updates',
  '/books/rk-bali-air-regulations',
  '/subjects/air-regulations',
  '/',
  '/api/dgca-results',
  '/sitemap.xml',
]
const PING = [
  '/guides/dgca-exam-guides/bharatiya-vayuyan-niyam-2026',
  '/guides/dgca-exam-guides/bharatiya-vayuyan-adhiniyam-2024',
  '/dgca-updates',
  '/guides/become-a-pilot/arts-commerce-to-pilot',
].map(p => `${SITE}${p}`)

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET
  if (!secret) return Response.json({ error: 'CRON_SECRET is not set' }, { status: 500 })
  if (req.headers.get('authorization') !== `Bearer ${secret}`) return Response.json({ error: 'Unauthorized' }, { status: 401 })
  const test = new URL(req.url).searchParams.get('test') === '1'
  const at = test ? new Date('2027-01-01T00:01:00+05:30') : new Date()

  if (!isNiyamInForce(at)) return Response.json({ ok: true, skipped: 'the Niyam is not in force yet' })
  // The schedule repeats every 31 December: act only in the first three days.
  if (at.getTime() - NIYAM_IN_FORCE_AT > 3 * 86400000) return Response.json({ ok: true, skipped: 'already switched' })

  for (const p of PAGES) revalidatePath(p)
  const indexNow = test ? ['skipped (test run)'] : await pingIndexNow(PING).catch(e => [`failed: ${e instanceof Error ? e.message : e}`])

  const line = `The site switched to "in force" wording for the Bharatiya Vayuyan Niyam: ${PAGES.length - 2} pages refreshed, IndexNow ${test ? 'skipped' : 'pinged'} for ${PING.length} URLs.`
  let emailError: string | null = null
  await sendOwnerEmail({
    subject: `${test ? '[Test] ' : ''}Bharatiya Vayuyan Niyam: site switched to "in force"`,
    text: `${test ? '[Test run, as if 00:01 IST on 1 January 2027.] ' : ''}${line}`,
    html: `<p>${test ? '<strong>[Test run, as if 00:01 IST on 1 January 2027.]</strong> ' : ''}${line}</p>`,
  }).catch(e => { emailError = String(e?.message ?? e) })

  return Response.json({ ok: !emailError, test, revalidated: PAGES, indexNow, emailError })
}
