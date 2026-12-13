import { createHmac, timingSafeEqual } from 'crypto'

// The signed "Ignore" link on each item in the trend digest email. It opens a confirmation
// page (app/api/trends/ignore); the button there sets the item's trend_items rows to
// 'ignored', so it never appears in a digest again. A confirmation step, not a one-click link,
// because email scanners open every link in a message. Signed with CRON_SECRET; valid 60 days.

const SITE = 'https://www.propilotlicence.com'
export const IGNORE_LINK_DAYS = 60

const payload = (fps: string[], exp: number) => `trend-ignore:${[...fps].sort().join('\n')}:${exp}`

function sign(fps: string[], exp: number): string {
  const secret = process.env.CRON_SECRET
  if (!secret) throw new Error('CRON_SECRET is not set')
  return createHmac('sha256', secret).update(payload(fps, exp)).digest('base64url')
}

export function ignoreLink(fps: string[], exp = Math.floor(Date.now() / 1000) + IGNORE_LINK_DAYS * 86400): string {
  const q = new URLSearchParams()
  for (const fp of fps) q.append('fp', fp)
  q.set('exp', String(exp))
  q.set('sig', sign(fps, exp))
  return `${SITE}/api/trends/ignore?${q}`
}

export function verifyIgnore(fps: string[], exp: number, sig: string): 'ok' | 'expired' | 'bad' {
  if (!fps.length || !Number.isInteger(exp)) return 'bad'
  let expected: Buffer
  try { expected = Buffer.from(sign(fps, exp)) } catch { return 'bad' }
  const given = Buffer.from(sig)
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return 'bad'
  return exp * 1000 < Date.now() ? 'expired' : 'ok'
}
