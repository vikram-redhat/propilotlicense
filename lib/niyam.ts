// The switch to "in force": the Bharatiya Vayuyan Niyam, 2026 comes into force at 00:00 IST
// on 1 January 2027 and repeals the Aircraft Rules, 1937 (rule 220). Every page that words
// it in the future tense switches with isNiyamInForce(), so the site flips by itself with no
// deploy on the day. Pages with fixed text are revalidated hourly, and on demand at 00:05 IST
// on 1 January by app/api/cron/niyam-in-force.
//
// Testing: outside production (local dev, or a Vercel preview), FAKE_NOW=<ISO time> fakes the
// clock for this switch and for todayInIndia() (lib/dgca-exams.ts), e.g.
// FAKE_NOW=2027-01-01T00:01:00+05:30. It's ignored in production.

export const NIYAM_IN_FORCE_DATE = '2027-01-01'
export const NIYAM_IN_FORCE_AT = Date.parse('2027-01-01T00:00:00+05:30')

export function now(): Date {
  const fake = process.env.VERCEL_ENV !== 'production' ? process.env.FAKE_NOW : undefined
  const t = fake ? Date.parse(fake) : NaN
  return Number.isNaN(t) ? new Date() : new Date(t)
}

export function isNiyamInForce(at: Date = now()): boolean {
  return at.getTime() >= NIYAM_IN_FORCE_AT
}

// One value before, another after.
export function niyamSwitch<T>(before: T, after: T, at?: Date): T {
  return isNiyamInForce(at) ? after : before
}

// The sitemap's lastmod for pages whose wording switches: 1 January 2027 once in force.
export function niyamLastmod(at?: Date): string | undefined {
  return isNiyamInForce(at) ? NIYAM_IN_FORCE_DATE : undefined
}

// Applies [before, after] text swaps once in force. A "before" that's no longer in the text
// is logged (the editorial text changed), never thrown, so a page still renders.
export type Swap = readonly [before: string, after: string]
export function applyInForce(text: string, swaps: readonly Swap[], where: string, at?: Date): string {
  if (!isNiyamInForce(at)) return text
  let out = text
  for (const [before, after] of swaps) {
    if (!out.includes(before)) { console.error(`[niyam] ${where}: text to switch not found: ${before.slice(0, 80)}`); continue }
    out = out.split(before).join(after)
  }
  return out
}
