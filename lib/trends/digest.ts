import crypto from 'crypto'
import type { SupabaseClient } from '@supabase/supabase-js'
import { fetchSearchConsole, gscConfigured, tokens, type GscResult, type Topic } from './gsc'
import { dedupeStories, fetchNews, fetchOfficial, KNOWN_BLOCKED, run, sitePages, type Item, type Page, type SourceReport } from './sources'
import { signalOf, suggest, type Covered, type Suggestion, type SuggestResult } from './suggest'
import { ignoreLink } from './ignore'
import { freshTopics as listable, topicStates, type ShownRow } from './shown'
import { TRENDS_URL, unsentTrends, type StoredTrend } from './google-trends'
import { monthlyApiSpend } from '@/lib/ai/claude'
import { MODELS } from '@/lib/ai/models'

// The weekly trend digest (run by app/api/cron/trends): what students are starting to search for
// and what's changing at DGCA and the ministry, each with a suggested page to write or update.
// It never publishes anything. trend_items remembers what was sent, so nothing is suggested
// twice; trend_runs logs each run, so a source failing twice in a row is flagged.
// Tables: scripts/migrate_trend_digest_20261213.sql.

const SITE = 'https://www.propilotlicence.com'
const KIND_LABEL = { new: 'New', rising: 'Rising', weak: 'Weak', gap: 'Gap', back: 'Back (changed a lot since last shown)' } as const
type Kind = keyof typeof KIND_LABEL

const sha = (s: string) => crypto.createHash('sha1').update(s).digest('hex').slice(0, 20)
const itemFp = (i: Item) => `item:${sha([...new Set(tokens(i.title))].sort().join(' '))}`
const topicFp = (kind: Kind, t: Topic) => `gsc:${kind}:${t.key}`

export type Digest = {
  subject: string; text: string; html: string
  sources: SourceReport[]; failingTwice: string[]
  method: SuggestResult['method'] | null; methodNote: string | null
  suggestions: Suggestion[]; covered: Covered[]; tables: Record<Kind, Topic[]>; official: Item[]; news: Item[]; trends: StoredTrend[]
  rows: { fingerprint: string; source: string; title: string; url: string | null; published_at: string | null; status: 'new' | 'sent'; data: object }[]
  gscRange: GscResult['range'] | null
}

// replay (dry runs only, ?dry=1&replay=1): items sent by the last weekly digest count as fresh,
// so its week can be re-run with changed code. Ignored items stay out.
// noModel (dry runs only, ?dry=1&model=0): keyword rules instead of Claude, so nothing is spent.
export async function buildDigest(db: SupabaseClient, opts: { replay?: boolean; noModel?: boolean } = {}): Promise<Digest> {
  const sources: SourceReport[] = []
  const { data: lastWeekly } = await db.from('trend_runs').select('ran_at').in('trigger', ['cron', 'manual']).eq('ok', true).order('ran_at', { ascending: false }).limit(1)
  const since = lastWeekly?.[0]?.ran_at ?? new Date(Date.now() - 7 * 86400000).toISOString()
  // The run is logged just after its items are marked sent: allow 15 minutes before it.
  const replayFrom = new Date(Date.parse(since) - 15 * 60000).toISOString()

  // Search Console topics already sent or ignored, with the figures last shown (lib/trends/shown.ts).
  const shownRows: ShownRow[] = []
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db.from('trend_items').select('fingerprint, status, sent_at, data').like('fingerprint', 'gsc:%').in('status', ['sent', 'ignored']).order('id').range(from, from + 999)
    if (error) throw new Error(`trend_items: ${error.message} (has scripts/migrate_trend_digest_20261213.sql been run?)`)
    shownRows.push(...(data ?? []) as ShownRow[])
    if ((data ?? []).length < 1000) break
  }
  const states = topicStates(shownRows, opts.replay ? replayFrom : undefined)
  const watch = new Set([...states].filter(([, s]) => s.last && !s.ignored).map(([k]) => k))

  const pages: Page[] = await run(sources, 'Our pages (sitemap titles, headings and FAQs)', sitePages)
  const [gscList, official, news] = await Promise.all([
    run(sources, 'Search Console', async () => [await fetchSearchConsole(pages, watch)]),
    fetchOfficial(sources),
    fetchNews(sources),
  ])
  // Google Trends is read twice a day by its own job (app/api/cron/trends-daily): its stored,
  // unsent matches are listed here, and its runs since the last digest are summed up as a source.
  const trends = await unsentTrends(db)
  const { data: dailyRuns } = await db.from('trend_runs').select('ok, error').in('trigger', ['daily', 'daily-manual']).gt('ran_at', since)
  const runs = dailyRuns ?? [], failedDaily = runs.filter(r => !r.ok)
  // Failing only if no run since the last digest worked; a partial failure is noted.
  sources.push({
    name: 'Google Trends: Trending now (India), twice a day',
    ok: failedDaily.length < runs.length,
    fetched: trends.length,
    error: !runs.length ? 'no runs since the last digest' : failedDaily.length ? `${failedDaily.length} of ${runs.length} runs failed (last: ${failedDaily.at(-1)?.error ?? 'unknown'})` : null,
    blocked: [],
  })
  const gsc = gscList[0] ?? null
  if (gsc) sources.find(s => s.name === 'Search Console')!.fetched = gsc.queries

  // What was already sent (or marked ignored) is left out.
  const officialItems = dedupeStories(official)
  const officialKeys = new Set(officialItems.map(itemFp))
  const newsItems = dedupeStories(news).filter(i => !officialKeys.has(itemFp(i)))
  const fps = [...officialItems, ...newsItems].map(itemFp)
  const seen = new Set<string>()
  for (let i = 0; i < fps.length; i += 200) {
    const { data, error } = await db.from('trend_items').select('fingerprint, status, sent_at').in('fingerprint', fps.slice(i, i + 200)).in('status', ['sent', 'ignored'])
    if (error) throw new Error(`trend_items: ${error.message} (has scripts/migrate_trend_digest_20261213.sql been run?)`)
    for (const r of data ?? []) if (!(opts.replay && r.status === 'sent' && r.sent_at && Date.parse(r.sent_at) >= Date.parse(replayFrom))) seen.add(r.fingerprint)
  }

  const freshTopics = listable(gsc?.topics ?? [], states)
  const freshItems = [...officialItems, ...newsItems].filter(i => !seen.has(itemFp(i)))

  // Suggestions are drawn from the 40 biggest fresh topics and every fresh item.
  const topicCands = freshTopics.slice(0, 40).map((t, n) => ({ id: `t${n}`, t }))
  const itemCands = freshItems.map((i, n) => ({ id: `i${n}`, i }))
  const result = await suggest(topicCands, itemCands, pages, { noModel: opts.noModel })
  const relevant = new Set(result.relevantItemIds)
  const keptItems = itemCands.filter(c => relevant.has(c.id)).map(c => c.i)

  const tables = Object.fromEntries((Object.keys(KIND_LABEL) as Kind[]).map(k =>
    [k, freshTopics.filter(t => t.kinds.includes(k)).slice(0, 10)])) as Record<Kind, Topic[]>

  // Two failures in a row: this run and the last one.
  const { data: last } = await db.from('trend_runs').select('sources').in('trigger', ['cron', 'manual']).order('ran_at', { ascending: false }).limit(1)
  const lastFailed = new Set(((last?.[0]?.sources ?? []) as SourceReport[]).filter(s => !s.ok).map(s => s.name))
  const failingTwice = sources.filter(s => !s.ok && lastFailed.has(s.name)).map(s => s.name)

  // One line on this month's Claude API spend (lib/ai/claude.ts logs every call).
  const spend = await monthlyApiSpend()
  const spendLine = spend ? `Claude API spend this month: $${spend.usd.toFixed(2)} across ${spend.calls} calls.` : 'Claude API spend this month: not available (has scripts/migrate_api_usage_20261226.sql been run?).'

  const digest = render({
    sources, failingTwice, result, tables, gsc, trends, spendLine,
    official: keptItems.filter(i => i.source !== 'news'), news: keptItems.filter(i => i.source === 'news'),
    topicById: new Map(topicCands.map(c => [c.id, c.t])), itemById: new Map(itemCands.map(c => [c.id, c.i])),
  })

  // Rows to save if the email goes out: shown items as 'sent', the rest as 'new'.
  const shownTopicFps = new Set<string>()
  for (const k of Object.keys(tables) as Kind[]) for (const t of tables[k]) shownTopicFps.add(topicFp(k, t))
  for (const s of [...result.suggestions, ...result.covered]) for (const id of s.basedOn) {
    const t = topicCands.find(c => c.id === id)?.t
    if (t) for (const k of t.kinds) shownTopicFps.add(topicFp(k, t))
  }
  const shownItems = new Set(keptItems.map(itemFp))
  for (const s of result.suggestions) for (const id of s.basedOn) { const i = itemCands.find(c => c.id === id)?.i; if (i) shownItems.add(itemFp(i)) }
  const rows: Digest['rows'] = []
  for (const t of freshTopics) for (const k of t.kinds) {
    const fp = topicFp(k, t)
    rows.push({ fingerprint: fp, source: `gsc-${k}`, title: t.label, url: t.page, published_at: null, status: shownTopicFps.has(fp) ? 'sent' : 'new', data: { week: t.week, prior: t.prior, position: t.bestPosition, queries: t.queries.slice(0, 10) } })
  }
  for (const i of freshItems) {
    const fp = itemFp(i)
    rows.push({ fingerprint: fp, source: i.source, title: i.title, url: i.url, published_at: i.publishedAt, status: shownItems.has(fp) ? 'sent' : 'new', data: { publisher: i.publisher } })
  }
  // Every listed trend is marked sent (its stored data kept).
  for (const t of trends) rows.push({ fingerprint: t.fingerprint, source: 'google-trends', title: t.title, url: t.url, published_at: t.published_at, status: 'sent', data: t.data })
  return { ...digest, sources, failingTwice, method: result.method, methodNote: result.error ?? null, suggestions: result.suggestions, covered: result.covered, tables, official: keptItems.filter(i => i.source !== 'news'), news: keptItems.filter(i => i.source === 'news'), trends, rows, gscRange: gsc?.range ?? null }
}

// ── The email ───────────────────────────────────────────────────────────────────────────────
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
// Google News gives its own date, not the source's: shown as "seen in news <date>".
const when = (i: Item) => i.source === 'dgca' ? ist(i.publishedAt) : i.publishedAt ? `seen in news ${ist(i.publishedAt)}` : ''
const ist = (iso: string | null) => iso ? new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' }) : ''
// A topic back after changing a lot: the figures when it was last shown, and now.
const wasText = (t: Topic) => t.was ? `back: last shown ${ist(t.was.shownAt)} with ${t.was.week} impressions${t.was.position !== null ? `, best position ${t.was.position.toFixed(1)}` : ''}; now ${t.week}${t.bestPosition !== null ? `, ${t.bestPosition.toFixed(1)}` : ''}` : ''
const pathOf = (u: string | null) => { try { return u ? new URL(u).pathname : '' } catch { return u ?? '' } }

function actionText(s: Suggestion): string {
  if (s.action === 'new_page') return `Write a new page: "${s.workingTitle}"`
  if (s.action === 'add_faq') return `Add an FAQ to ${s.pagePath}${s.section && s.section !== 'FAQ' ? ` (${s.section})` : ''}`
  return `Update ${s.pagePath}${s.section ? `: ${s.section}` : ''}`
}

function render(o: {
  sources: SourceReport[]; failingTwice: string[]; result: SuggestResult; tables: Record<Kind, Topic[]>; gsc: GscResult | null; spendLine: string
  official: Item[]; news: Item[]; trends: StoredTrend[]; topicById: Map<string, Topic>; itemById: Map<string, Item>
}): { subject: string; text: string; html: string } {
  const n = o.result.suggestions.length
  // Ignore links: a topic is ignored under every kind, so it can't come back as another one.
  const topicFps = (t: Topic) => (Object.keys(KIND_LABEL) as Kind[]).map(k => topicFp(k, t))
  const suggestionFps = (s: Suggestion) => [...new Set(s.basedOn.flatMap(id => {
    const t = o.topicById.get(id); if (t) return topicFps(t)
    const i = o.itemById.get(id); return i ? [itemFp(i)] : []
  }))]
  const ign = (fps: string[]) => fps.length ? ignoreLink(fps) : null
  const ignA = (fps: string[]) => { const u = ign(fps); return u ? ` <a href="${esc(u)}" style="color:#94a3b8;font-size:12px">Ignore</a>` : '' }
  const tableCount = Object.values(o.tables).reduce((a, t) => a + t.length, 0)
  const nothing = n === 0 && tableCount === 0 && o.official.length === 0 && o.news.length === 0 && o.trends.length === 0

  const warn: string[] = []
  if (o.failingTwice.length) warn.push(`Failing two runs in a row: ${o.failingTwice.join('; ')}.`)
  if (!gscConfigured()) warn.push('Search Console is not connected (GSC_SERVICE_ACCOUNT_JSON isn\'t set), so this digest has no search data.')
  else if (!o.gsc) warn.push(`Search Console failed: ${o.sources.find(s => s.name === 'Search Console')?.error ?? 'unknown error'}.`)
  if (o.result.error) warn.push(o.result.error)

  const order = (n: string) => n === 'Search Console' ? 0 : n.startsWith('Our pages') ? 1 : n.startsWith('Google News') ? 3 : 2
  const sourceLines = [...o.sources].sort((a, b) => order(a.name) - order(b.name) || a.name.localeCompare(b.name)).map(s => `${s.ok ? '✓' : '✗'} ${s.name}: ${s.ok ? `${s.fetched} fetched${s.error ? ` (${s.error})` : ''}` : `failed (${s.error})`}${s.blocked.length ? `, blocked: ${s.blocked.join(' ')}` : ''}`)
  sourceLines.push(...KNOWN_BLOCKED.map(b => `– Not fetched: ${b}`))
  const methodLine = o.result.method === 'claude' ? `Relevance and suggestions: Claude (${MODELS.digest}).` : o.result.modelOff ? 'Relevance and suggestions: keyword rules (Claude switched off for this dry run).' : 'Relevance and suggestions: keyword rules (no Anthropic key, or Claude failed).'
  const range = o.gsc ? `Search Console: ${o.gsc.range.week[0]} to ${o.gsc.range.week[1]}, compared with ${o.gsc.range.prior[0]} to ${o.gsc.range.prior[1]}.` : ''

  if (nothing) {
    const subject = 'ProPilotLicence trends: nothing new this week'
    const text = [...warn, 'Nothing new this week.', '', range, methodLine, o.spendLine, ...sourceLines].filter(Boolean).join('\n')
    const html = `<div style="font-family:system-ui,sans-serif;font-size:14px;color:#1e293b">${warn.map(w => `<p style="color:#b91c1c"><b>${esc(w)}</b></p>`).join('')}<p>Nothing new this week.</p><p style="color:#64748b;font-size:12px">${esc(range)}<br>${esc(methodLine)}<br>${esc(o.spendLine)}<br>${sourceLines.map(esc).join('<br>')}</p></div>`
    return { subject, text, html }
  }

  const coveredLabel = (c: Covered) => c.basedOn.map(id => { const t = o.topicById.get(id); return t ? `${t.label}${t.was ? ` (${wasText(t)})` : ''}` : o.itemById.get(id)?.title ?? id }).join('; ')
  const subject = `ProPilotLicence trends: ${n} suggestion${n === 1 ? '' : 's'} for this week`
  const links = (s: Suggestion) => [...new Map(s.basedOn.flatMap(id => {
    const t = o.topicById.get(id); if (t) return t.page ? [{ label: pathOf(t.page), url: t.page }] : []
    const i = o.itemById.get(id); return i ? [{ label: i.publisher ?? i.source, url: i.url }] : []
  }).map(l => [l.url, l])).values()]

  // Text
  const T: string[] = warn.length ? [...warn.map(w => `!! ${w}`), ''] : []
  T.push(`TOP SUGGESTIONS (${n})`)
  o.result.suggestions.forEach((s, k) => {
    T.push(`${k + 1}. ${actionText(s)}`, `   Signal: ${s.signal}`, `   Why: ${s.why}`)
    for (const l of links(s)) T.push(`   ${l.url}`)
    const u = ign(suggestionFps(s)); if (u) T.push(`   Ignore: ${u}`)
  })
  if (o.result.covered.length) {
    T.push('', `ALREADY COVERED (${o.result.covered.length})`)
    for (const c of o.result.covered) T.push(`- ${coveredLabel(c)}: already covered on ${c.pagePath} (${c.coveredBy})`)
  }
  for (const k of Object.keys(KIND_LABEL) as Kind[]) {
    T.push('', `SEARCH CONSOLE: ${KIND_LABEL[k].toUpperCase()} (${o.tables[k].length})`)
    for (const t of o.tables[k]) T.push(`- ${signalOf(t)}${t.queries.length > 1 ? ` [+${t.queries.length - 1} similar]` : ''}`, `  Ignore: ${ign(topicFps(t))}`)
  }
  T.push('', `OFFICIAL (${o.official.length})`, ...o.official.map(i => `- ${when(i)} · ${i.publisher ?? ''}: ${i.title}\n  ${i.url}\n  Ignore: ${ign([itemFp(i)])}`))
  T.push('', `NEWS (${o.news.length})`, ...o.news.map(i => `- ${when(i)} · ${i.publisher ?? ''}: ${i.title}\n  ${i.url}\n  Ignore: ${ign([itemFp(i)])}`))
  T.push('', `GOOGLE TRENDS, INDIA (${o.trends.length})`, ...o.trends.map(t => `- ${ist(t.published_at)} · ${t.title}${t.data.traffic ? ` (${t.data.traffic} searches)` : ''}${t.data.urgent ? ' [emailed same day]' : ''}${t.data.news.slice(0, 2).map(x => `\n  ${x.source}: ${x.title}\n  ${x.url}`).join('')}\n  Ignore: ${ign([t.fingerprint])}`))
  T.push('', range, methodLine, o.spendLine, ...sourceLines, '', 'Nothing here is published. Already-sent items are left out of later digests, unless a search topic changes a lot (impressions at least double, with 20 or more, or the best position 3 or more places worse).')

  // HTML
  const h = (s: string) => `<h3 style="margin:24px 0 8px;font-size:15px">${s}</h3>`
  const a = (url: string, label: string) => `<a href="${esc(url)}" style="color:#1d4ed8">${esc(label)}</a>`
  const topicRows = (ts: Topic[]) => ts.length ? `<table style="border-collapse:collapse;font-size:13px;width:100%">${['<tr style="text-align:left;color:#64748b"><th>Topic</th><th>This week</th><th>28 days before</th><th>Best pos.</th><th>Page</th><th></th></tr>', ...ts.map(t => `<tr style="border-top:1px solid #e2e8f0"><td>${esc(t.label)}${t.queries.length > 1 ? `<br><span style="color:#64748b;font-size:12px">+${t.queries.length - 1} similar: ${esc(t.queries.slice(1, 4).join('; '))}</span>` : ''}</td><td>${t.week}${t.was ? `<br><span style="color:#b45309;font-size:12px">was ${t.was.week} on ${ist(t.was.shownAt)}</span>` : ''}</td><td>${t.prior}</td><td>${t.bestPosition?.toFixed(1) ?? ''}${t.was ? `<br><span style="color:#b45309;font-size:12px">was ${t.was.position?.toFixed(1) ?? 'none'}</span>` : ''}</td><td>${t.page ? a(t.page, pathOf(t.page)) : ''}</td><td>${ignA(topicFps(t))}</td></tr>`)].join('')}</table>` : '<p style="color:#64748b">None.</p>'
  const itemList = (is: Item[]) => is.length ? `<ul style="padding-left:18px">${is.map(i => `<li>${esc(when(i))} · ${esc(i.publisher ?? i.source)}: ${a(i.url, i.title)}${ignA([itemFp(i)])}</li>`).join('')}</ul>` : '<p style="color:#64748b">None.</p>'
  const html = `<div style="font-family:system-ui,sans-serif;font-size:14px;color:#1e293b;max-width:760px">
${warn.map(w => `<p style="color:#b91c1c;margin:0 0 8px"><b>${esc(w)}</b></p>`).join('')}
${h(`Top suggestions (${n})`)}
${n ? `<ol style="padding-left:18px">${o.result.suggestions.map(s => `<li style="margin-bottom:12px"><b>${esc(actionText(s))}</b><br>Signal: ${esc(s.signal)}<br><span style="color:#475569">${esc(s.why)}</span>${links(s).length ? `<br>${links(s).map(l => a(l.url, l.label)).join(' · ')}` : ''}${ignA(suggestionFps(s))}</li>`).join('')}</ol>` : '<p style="color:#64748b">No suggestions this week.</p>'}
${o.result.covered.length ? `${h(`Already covered (${o.result.covered.length})`)}<ul style="padding-left:18px;color:#475569">${o.result.covered.map(c => `<li>${esc(coveredLabel(c))}: already covered on ${a(SITE + c.pagePath, c.pagePath)} (${esc(c.coveredBy)})</li>`).join('')}</ul>` : ''}
${(Object.keys(KIND_LABEL) as Kind[]).map(k => `${h(`Search Console: ${KIND_LABEL[k]}`)}${topicRows(o.tables[k])}`).join('\n')}
${h(`Official (${o.official.length})`)}${itemList(o.official)}
${h(`News (${o.news.length})`)}${itemList(o.news)}
${h(`Google Trends, India (${o.trends.length})`)}${o.trends.length ? `<ul style="padding-left:18px">${o.trends.map(t => `<li style="margin-bottom:6px">${esc(ist(t.published_at))} · <b>${esc(t.title)}</b>${t.data.traffic ? ` <span style="color:#64748b">(${esc(t.data.traffic)} searches)</span>` : ''}${t.data.urgent ? ' <span style="color:#b91c1c;font-size:12px">emailed same day</span>' : ''}${ignA([t.fingerprint])}${t.data.news.slice(0, 2).map(x => `<br><span style="font-size:13px">${esc(x.source)}: ${a(x.url, x.title)}</span>`).join('')}</li>`).join('')}</ul>` : `<p style="color:#64748b">None matched this week. ${a(TRENDS_URL, 'Source')}</p>`}
<p style="color:#64748b;font-size:12px;margin-top:24px">${esc(range)}<br>${esc(methodLine)}<br>${esc(o.spendLine)}<br>${sourceLines.map(esc).join('<br>')}<br>Nothing here is published. Already-sent items are left out of later digests, unless a search topic changes a lot (impressions at least double, with 20 or more, or the best position 3 or more places worse); Ignore keeps an item out for good (it asks you to confirm; links last 60 days). ${a(SITE, 'propilotlicence.com')}</p>
</div>`
  return { subject, text: T.join('\n'), html }
}
