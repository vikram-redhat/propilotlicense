import { tokens } from './gsc'

// The official and news sources for the weekly trend digest (lib/trends/digest.ts). Each source
// reports what it fetched and any URL it couldn't read, so a blocked or broken site is named in
// the email rather than silently missing.
//
// Checked 13 Dec 2026: DGCA's home page carries its "What's New" list in the HTML, but its CAR,
// circular and public-notice lists are loaded by the page's own scripts, and the Ministry of
// Civil Aviation's site refuses automated requests (403 from Vercel), and PIB's RSS returns an
// empty page, so neither is fetched directly (KNOWN_BLOCKED, listed in every email).
// Google News searches restricted to pib.gov.in, dgca.gov.in and civilaviation.gov.in cover the
// official releases instead (including PIB's releases for the ministry).

export type Item = {
  source: string          // 'dgca' | 'official-news' | 'news'
  title: string
  url: string
  publisher: string | null
  publishedAt: string | null   // ISO
  summary: string | null
}

export const KNOWN_BLOCKED = [
  'https://www.civilaviation.gov.in/ (refuses automated requests; its pages come via Google News)',
  'https://pib.gov.in/RssMain.aspx (returns an empty page; PIB releases come via Google News)',
  "DGCA's CAR, circular and public-notice lists (loaded by the page's scripts; only What's New is read)",
]

export type SourceReport = { name: string; ok: boolean; fetched: number; error: string | null; blocked: string[] }

const UA = 'Mozilla/5.0 (compatible; ProPilotLicenceTrends/1.0; +https://www.propilotlicence.com)'
const DAY = 86400000

export async function get(url: string, timeoutMs = 15000): Promise<string> {
  const res = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(timeoutMs), cache: 'no-store' })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.text()
}

export const decode = (s: string) => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/<[^>]+>/g, ' ')
  .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
  .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n))).replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim()

// ── DGCA home page: "What's New" ────────────────────────────────────────────────────────────
export const DGCA_HOME = 'https://www.dgca.gov.in/digigov-portal/'
async function dgcaWhatsNew(): Promise<Item[]> {
  const html = await get(DGCA_HOME, 20000)
  const items: Item[] = []
  const re = /class="dynamic-news-title"[^>]*>([\s\S]*?)<\/a>[\s\S]*?dynamic-news-meta">\s*(\d{2})\.(\d{2})\.(\d{4})[\s\S]*?dynamic-news-content">([\s\S]*?)<\/p>/g
  for (const m of html.matchAll(re)) {
    items.push({ source: 'dgca', title: decode(m[1]), url: DGCA_HOME, publisher: 'DGCA', publishedAt: new Date(`${m[4]}-${m[3]}-${m[2]}T00:00:00+05:30`).toISOString(), summary: decode(m[5]).slice(0, 300) })
  }
  if (!items.length && !/What's New/.test(html)) throw new Error('page layout changed: no What\'s New section')
  return items
}

// ── Google News RSS ─────────────────────────────────────────────────────────────────────────
const newsUrl = (q: string, days: number) =>
  `https://news.google.com/rss/search?q=${encodeURIComponent(`${q} when:${days}d`)}&hl=en-IN&gl=IN&ceid=IN:en`

// Google News answers 429 to bursts: requests go one at a time, a little apart, with one retry.
let newsQueue: Promise<unknown> = Promise.resolve()
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms))
function newsGet(url: string): Promise<string> {
  const p = newsQueue.then(async () => {
    try { return await get(url) } catch (e) {
      if (!(e instanceof Error && e.message === 'HTTP 429')) throw e
      await sleep(3000)
      return get(url)
    } finally { await sleep(400) }
  })
  newsQueue = p.catch(() => {})
  return p
}

// The DGCA Pariksha portal (pariksha.dgca.gov.in, "DGCA Pariksha" in Google News) is left out of
// the digest: the twice-daily DGCA notice check already covers its notices.
export function isPariksha(i: Pick<Item, 'url' | 'publisher'>, sourceUrl = ''): boolean {
  return /pariksha\.dgca\.gov\.in/i.test(`${i.url} ${sourceUrl}`) || /dgca pariksha/i.test(i.publisher ?? '')
}

async function googleNews(q: string, days: number, source: string): Promise<Item[]> {
  const xml = await newsGet(newsUrl(q, days))
  const since = Date.now() - days * DAY
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(([, it]) => {
    const pick = (tag: string) => it.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`))?.[1] ?? ''
    const publisher = decode(pick('source')) || null
    const sourceUrl = it.match(/<source[^>]*\burl="([^"]*)"/)?.[1] ?? ''
    let title = decode(pick('title'))
    if (publisher && title.endsWith(` - ${publisher}`)) title = title.slice(0, -(publisher.length + 3))
    const date = Date.parse(pick('pubDate'))
    const item: Item = { source, title, url: decode(pick('link')), publisher, publishedAt: isNaN(date) ? null : new Date(date).toISOString(), summary: null }
    return isPariksha(item, sourceUrl) ? null : item
  }).filter((i): i is Item => !!i && !!i.title && (!i.publishedAt || Date.parse(i.publishedAt) >= since))
}

export const OFFICIAL_QUERIES = [
  'site:pib.gov.in ("civil aviation" OR DGCA OR pilot OR "Bharatiya Vayuyan")',
  'site:dgca.gov.in',
  'site:civilaviation.gov.in',
  '"Bharatiya Vayuyan" (Adhiniyam OR Niyam OR amendment OR draft)',
]
export const NEWS_QUERIES = [
  '"DGCA pilot"', '"DGCA exam"', '"pilot licence India"', '"commercial pilot licence India"',
  '"Bharatiya Vayuyan"', '"flying training organisation India"',
  // DGCA's own CAR lists can't be read (see above), so CAR changes come in through the news.
  '"DGCA draft CAR"', '"DGCA Civil Aviation Requirements"',
]

// Same story from several outlets → one item: titles whose words overlap by 60% or more.
export function dedupeStories(items: Item[]): Item[] {
  const kept: { item: Item; words: Set<string> }[] = []
  for (const item of items) {
    const words = new Set(tokens(item.title))
    const dup = kept.find(k => {
      const shared = [...words].filter(w => k.words.has(w)).length
      return shared / Math.max(1, Math.min(words.size, k.words.size)) >= 0.6
    })
    if (!dup) kept.push({ item, words })
    else if (item.source !== 'news' && dup.item.source === 'news') dup.item = item // prefer the official copy
  }
  return kept.map(k => k.item)
}

// ── Our own pages (for the Gap check and the suggestions) ─────────────────────────────────
// h2s, h3s and faqs (the FAQ questions, from FAQ markup or FAQPage schema) let the suggestions
// see what a page already covers; only the pages matched to a search topic are sent to the model.
export type Page = { url: string; path: string; title: string; h1: string; h2s: string[]; h3s: string[]; faqs: string[] }

const uniq = (xs: string[], max: number) => [...new Set(xs.map(x => x.slice(0, 140)).filter(Boolean))].slice(0, max)
function outline(html: string): Pick<Page, 'h2s' | 'h3s' | 'faqs'> {
  const all = (re: RegExp) => [...html.matchAll(re)].map(m => decode(m[1]))
  const schemaQs = [...html.matchAll(/"@type":"Question","name":"((?:[^"\\]|\\.)*)"/g)].map(m => { try { return JSON.parse(`"${m[1]}"`) as string } catch { return m[1] } })
  return {
    h2s: uniq(all(/<h2[^>]*>([\s\S]*?)<\/h2>/g), 40),
    h3s: uniq(all(/<h3[^>]*>([\s\S]*?)<\/h3>/g), 50),
    faqs: uniq([...all(/<p class="faq-q">([\s\S]*?)<\/p>/g), ...schemaQs.map(q => decode(q))], 30),
  }
}
export async function sitePages(): Promise<Page[]> {
  const xml = await get('https://www.propilotlicence.com/sitemap.xml')
  const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1].trim())
  const pages: Page[] = []
  for (let i = 0; i < urls.length; i += 10) {
    const batch = await Promise.all(urls.slice(i, i + 10).map(async url => {
      try {
        const html = await get(url, 10000)
        const title = decode(html.match(/<title[^>]*>([\s\S]*?)<\/title>/)?.[1] ?? '')
        const h1 = decode(html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1] ?? '')
        return { url, path: new URL(url).pathname, title, h1, ...outline(html) }
      } catch { return null }
    }))
    pages.push(...batch.filter((p): p is Page => !!p))
  }
  return pages
}

// Runs a fetcher, recording what it got. Never throws.
export async function run<T>(report: SourceReport[], name: string, fn: () => Promise<T[]>, blockedUrl?: string): Promise<T[]> {
  try {
    const items = await fn()
    report.push({ name, ok: true, fetched: items.length, error: null, blocked: [] })
    return items
  } catch (e) {
    const error = e instanceof Error ? (e.name === 'TimeoutError' ? 'timed out' : e.message) : String(e)
    report.push({ name, ok: false, fetched: 0, error, blocked: blockedUrl ? [blockedUrl] : [] })
    return []
  }
}

export async function fetchOfficial(report: SourceReport[]): Promise<Item[]> {
  const [dgca, ...news] = await Promise.all([
    run(report, 'DGCA home page (What\'s New)', dgcaWhatsNew, DGCA_HOME),
    ...OFFICIAL_QUERIES.map(q => run(report, `Google News: ${q}`, () => googleNews(q, 7, 'official-news'), newsUrl(q, 7))),
  ])
  // DGCA's list is short and rarely updated: keep only the last 30 days.
  return [...dgca.filter(i => !isPariksha(i) && (!i.publishedAt || Date.parse(i.publishedAt) > Date.now() - 30 * DAY)), ...news.flat()]
}

export async function fetchNews(report: SourceReport[]): Promise<Item[]> {
  const lists = await Promise.all(NEWS_QUERIES.map(q => run(report, `Google News: ${q}`, () => googleNews(q, 7, 'news'), newsUrl(q, 7))))
  return lists.flat()
}
