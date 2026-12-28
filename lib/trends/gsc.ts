import crypto from 'crypto'
import { readFileSync } from 'fs'
import type { Page } from './sources'
import type { Shown } from './shown'

// Search Console for the weekly trend digest (lib/trends/digest.ts): this week's queries compared
// with the 28 days before, grouped into topics.
//
// Credentials: GSC_SERVICE_ACCOUNT_JSON (the key JSON, raw or base64) for a service account with
// read access to the Search Console property. In local development only, GA_SC_KEY may point at
// a key file instead. Without either, the source reports "not configured" and the digest goes
// out without it.

type Key = { client_email: string; private_key: string }

function loadKey(): Key | null {
  const raw = process.env.GSC_SERVICE_ACCOUNT_JSON?.trim()
  if (raw) return JSON.parse(raw.startsWith('{') ? raw : Buffer.from(raw, 'base64').toString('utf8'))
  if (process.env.NODE_ENV === 'development' && process.env.GA_SC_KEY) return JSON.parse(readFileSync(process.env.GA_SC_KEY, 'utf8'))
  return null
}

export const gscConfigured = () => !!process.env.GSC_SERVICE_ACCOUNT_JSON?.trim()
  || (process.env.NODE_ENV === 'development' && !!process.env.GA_SC_KEY)

async function token(key: Key): Promise<string> {
  const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url')
  const now = Math.floor(Date.now() / 1000)
  const unsigned = `${b64({ alg: 'RS256', typ: 'JWT' })}.${b64({
    iss: key.client_email, scope: 'https://www.googleapis.com/auth/webmasters.readonly',
    aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600,
  })}`
  const signature = crypto.createSign('RSA-SHA256').update(unsigned).sign(key.private_key).toString('base64url')
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${unsigned}.${signature}` }),
  })
  const body = await res.json()
  if (!res.ok) throw new Error(`Google token: ${body.error_description ?? body.error}`)
  return body.access_token
}

type Row = { keys: [string, string]; impressions: number; clicks: number; position: number }

const day = (d: Date) => d.toISOString().slice(0, 10)
const addDays = (d: Date, n: number) => new Date(d.getTime() + n * 86400000)

export type Topic = {
  key: string
  label: string            // the query with the most impressions this week
  queries: string[]
  week: number             // impressions, last 7 days
  prior: number            // impressions, the 28 days before
  bestPosition: number | null
  page: string | null      // the page with the most impressions this week
  kinds: ('new' | 'rising' | 'weak' | 'gap' | 'back')[]   // 'back' is set by lib/trends/shown.ts
  was?: Shown              // for 'back': the figures when it was last shown
}

export type GscResult = { range: { week: [string, string]; prior: [string, string] }; topics: Topic[]; queries: number }

const STOP = new Set(['the', 'a', 'an', 'of', 'for', 'in', 'to', 'and', 'is', 'what', 'how', 'on', 'with', 'by', 'at', 'from', 'are', 'do', 'does', 'can', 'i', 'my', 'me'])
export function tokens(text: string): string[] {
  return text.toLowerCase().replace(/[^a-z0-9ऀ-ॿ ]+/g, ' ').split(/\s+/)
    .filter(t => t && !STOP.has(t))
    .map(t => (t.length > 3 && t.endsWith('s') && !t.endsWith('ss') ? t.slice(0, -1) : t))
}
// For the Gap check only (topic keys stay as they are, so sent topics keep their fingerprints):
// word stems, so "conducted" matches "conduct" and "schedules" matches "schedule"; and a year
// range in a title ("2026–27", "2026-2027") covers both years.
const stem = (t: string) => t.length > 5 && t.endsWith('ing') ? t.slice(0, -3)
  : t.length > 4 && t.endsWith('ed') ? t.slice(0, -2)
  : t.length > 4 && t.endsWith('es') && /(ss|x|ch|sh)es$/.test(t) ? t.slice(0, -2)
  : t
export const stems = (text: string) => new Set(tokens(text.replace(/\b(20\d\d)\s*[–—-]\s*(20)?(\d\d)\b/g, (_, a, _c, b) => `${a} 20${b}`)).map(stem))

// "dgca exam dates 2027", "2027 dgca exam date" → "2027 date dgca exam"
export const topicKey = (q: string) => [...new Set(tokens(q))].sort().join(' ')

// The Gap check: is a topic's every main word on one of our pages? Either in the page's title and
// H1, or in one H2, H3 or FAQ question together with the page's title and H1 (so "how to check
// your result" on the results guide covers "how to check dgca exam result"). Long words also
// match with one letter different ("bhartiya" / "bharatiya", "license" / "licence").
type PageText = Pick<Page, 'path' | 'title' | 'h1'> & Partial<Pick<Page, 'h2s' | 'h3s' | 'faqs'>>
type Cover = { path: string; text: string; words: Set<string> }
export function coverIndex(pages: PageText[]): Cover[] {
  return pages.flatMap(p => {
    const base = stems(`${p.title} ${p.h1}`)
    return [{ path: p.path, text: `${p.title} | ${p.h1}`, words: base },
      ...[...(p.h2s ?? []), ...(p.h3s ?? []), ...(p.faqs ?? [])].map(h => ({ path: p.path, text: h, words: new Set([...base, ...stems(h)]) }))]
  })
}
const oneOff = (a: string, b: string) => {
  if (Math.abs(a.length - b.length) > 1) return false
  let i = 0, j = 0, diff = 0
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue }
    if (++diff > 1) return false
    if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++ }
  }
  return diff + (a.length - i) + (b.length - j) <= 1
}
const hasWord = (words: Set<string>, t: string) => words.has(t) || (t.length >= 6 && [...words].some(w => w.length >= 6 && oneOff(w, t)))
export function coveredBy(key: string, index: Cover[]): Cover | null {
  const main = [...stems(key)].filter(t => t.length >= 3)
  if (!main.length) return null
  return index.find(c => main.every(t => hasWord(c.words, t))) ?? null
}

// watch: topic keys listed in an earlier digest. They are returned even with no kind this week,
// so lib/trends/shown.ts can tell whether they have changed a lot since.
export async function fetchSearchConsole(pages: PageText[], watch: Set<string> = new Set()): Promise<GscResult> {
  const key = loadKey()
  if (!key) throw new Error('not configured (no GSC_SERVICE_ACCOUNT_JSON)')
  const auth = `Bearer ${await token(key)}`
  const api = async (path: string, body?: object) => {
    const res = await fetch(`https://www.googleapis.com/webmasters/v3/${path}`, {
      method: body ? 'POST' : 'GET', headers: { Authorization: auth, 'Content-Type': 'application/json' },
      body: body && JSON.stringify(body), cache: 'no-store',
    })
    const json = await res.json()
    if (!res.ok) throw new Error(`Search Console: ${json?.error?.message ?? res.status}`)
    return json
  }
  const { siteEntry = [] } = await api('sites') as { siteEntry?: { siteUrl: string }[] }
  const urls = siteEntry.map(s => s.siteUrl)
  const site = ['sc-domain:propilotlicence.com', 'https://www.propilotlicence.com/', 'https://propilotlicence.com/'].find(u => urls.includes(u))
  if (!site) throw new Error('the service account has no access to the propilotlicence.com property')

  // Search Console data runs about 2 to 3 days behind.
  const end = addDays(new Date(), -3)
  const week: [string, string] = [day(addDays(end, -6)), day(end)]
  const prior: [string, string] = [day(addDays(end, -34)), day(addDays(end, -7))]
  const query = async ([startDate, endDate]: [string, string]) => ((await api(`sites/${encodeURIComponent(site)}/searchAnalytics/query`,
    { startDate, endDate, dimensions: ['query', 'page'], rowLimit: 25000 })).rows ?? []) as Row[]
  const [weekRows, priorRows] = await Promise.all([query(week), query(prior)])

  type Acc = { week: number; prior: number; best: number | null; pageImpr: Map<string, number>; queryImpr: Map<string, number> }
  const acc = new Map<string, Acc>()
  const get = (k: string) => acc.get(k) ?? (acc.set(k, { week: 0, prior: 0, best: null, pageImpr: new Map(), queryImpr: new Map() }), acc.get(k)!)
  for (const r of weekRows) {
    const a = get(topicKey(r.keys[0]))
    a.week += r.impressions
    a.best = a.best === null ? r.position : Math.min(a.best, r.position)
    a.pageImpr.set(r.keys[1], (a.pageImpr.get(r.keys[1]) ?? 0) + r.impressions)
    a.queryImpr.set(r.keys[0], (a.queryImpr.get(r.keys[0]) ?? 0) + r.impressions)
  }
  for (const r of priorRows) {
    const a = get(topicKey(r.keys[0]))
    a.prior += r.impressions
    a.queryImpr.set(r.keys[0], a.queryImpr.get(r.keys[0]) ?? 0)
  }

  const index = coverIndex(pages)
  const topics: Topic[] = []
  for (const [k, a] of acc) {
    if (!k) continue
    const kinds: Topic['kinds'] = []
    if (a.week >= 5 && a.prior === 0) kinds.push('new')
    // Rising: this week at least double the weekly average of the 28 days before.
    if (a.prior > 0 && a.week >= 10 && a.week >= 2 * (a.prior / 4)) kinds.push('rising')
    if (a.week >= 20 && a.best !== null && a.best > 10) kinds.push('weak')
    if (kinds.includes('new') || kinds.includes('rising')) {
      if (!coveredBy(k, index)) kinds.push('gap')
    }
    if (!kinds.length && !(watch.has(k) && a.week > 0)) continue
    const queries = [...a.queryImpr.entries()].sort((x, y) => y[1] - x[1]).map(([q]) => q)
    const page = [...a.pageImpr.entries()].sort((x, y) => y[1] - x[1])[0]?.[0] ?? null
    topics.push({ key: k, label: queries[0], queries, week: a.week, prior: a.prior, bestPosition: a.best, page, kinds })
  }
  topics.sort((x, y) => y.week - x.week)
  return { range: { week, prior }, topics, queries: new Set(weekRows.map(r => r.keys[0])).size }
}
