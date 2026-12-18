import crypto from 'crypto'
import type { SupabaseClient } from '@supabase/supabase-js'
import { sendOwnerEmail } from '@/lib/email'
import { decode, get } from './sources'

// Google Trends' "Trending now" feed for India, for the trend digest. Trends last a day or two
// and the feed only shows what's trending at that moment (about 10 searches), so it's read
// twice a day (app/api/cron/trends-daily) rather than by the weekly digest. Matching searches
// are stored in trend_items (source 'google-trends', status 'new') and listed in Monday's
// digest; an urgent one (DGCA or a rule) is emailed the same day.

export const TRENDS_URL = 'https://trends.google.com/trending/rss?geo=IN'
export const TRENDS_SOURCE = 'google-trends'

export type TrendNews = { title: string; url: string; source: string }
export type Trend = { title: string; traffic: string | null; publishedAt: string | null; news: TrendNews[] }

export async function fetchTrends(): Promise<Trend[]> {
  const xml = await get(TRENDS_URL)
  if (!/<rss/.test(xml)) throw new Error('not an RSS feed')
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(([, it]) => {
    const pick = (s: string, tag: string) => s.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`))?.[1] ?? ''
    const date = Date.parse(pick(it, 'pubDate'))
    return {
      title: decode(pick(it, 'title')),
      traffic: decode(pick(it, 'ht:approx_traffic')) || null,
      publishedAt: isNaN(date) ? null : new Date(date).toISOString(),
      news: [...it.matchAll(/<ht:news_item>([\s\S]*?)<\/ht:news_item>/g)].map(([, n]) => ({
        title: decode(pick(n, 'ht:news_item_title')), url: decode(pick(n, 'ht:news_item_url')), source: decode(pick(n, 'ht:news_item_source')),
      })).filter(n => n.title && n.url),
    }
  }).filter(t => t.title)
}

// The search and its news headlines are matched together: a trend is often just a name
// ("indigo"), and its headlines say what it's about. An airline's name counts as "airline".
const AIRLINE = /\bairlines?\b|\bindigo\b|air india|spicejet|akasa|vistara|alliance air|star air|fly ?91|air india express/i
const TOPIC = /\bdgca\b|\bpilots?\b|\bcpl\b|flying (school|training)|aviation exam|vayuyan/i
const AIRLINE_WITH = /\brules?\b|\bstrikes?\b|licen[cs]e/i
const CRASH = /\b(crash(es|ed)?|accidents?|mishap)\b/i
const RULE = /\brules?\b|regulation|\bnorms?\b|amend|\bcar\b|civil aviation requirement|vayuyan|adhiniyam|niyam|guideline|directive/i
// Urgent (emailed the same day): about pilots and their training, not just any DGCA story.
// Pilots, pilot licences, CPL/ATPL, DGCA exams, flying training, pilot eligibility, or the
// Bharatiya Vayuyan Adhiniyam/Niyam. A bare "DGCA" isn't enough: on 18 Dec 2026 a Kannada
// search about Bengaluru's second airport was emailed because one headline said DGCA.
const URGENT = /\bpilots?\b|\bcpl\b|\batpl\b|\bdgca\b[^\n]{0,40}\b(exams?|pariksha)\b|\b(exams?|pariksha)\b[^\n]{0,40}\bdgca\b|(flying|flight) (school|training|academy)|vayuyan|पायलट|वायुयान/i
// Airport construction, siting and infrastructure stories are never urgent (they can still be
// in Monday's digest). Checked against headlines and article URLs, whose slugs are usually
// English even when the headline isn't; includes "airport" in Hindi and Kannada.
const INFRA = /\b(second|new|greenfield|proposed|international) airport\b|airport[\s-](site|siting|locations?|construction|project|land|expansion|terminal|infrastructure)|second-airport|\brunways?\b|\bterminal[\s-]?\d|land acquisition|infrastructure|हवाई अड्डा|ವಿಮಾನ ನಿಲ್ದಾಣ/i

const text = (t: Trend) => [t.title, ...t.news.map(n => n.title)].join(' \n ')
export function matchTrend(t: Trend): boolean {
  const s = text(t)
  if (!(TOPIC.test(s) || (AIRLINE.test(s) && AIRLINE_WITH.test(s)))) return false
  return !CRASH.test(s) || RULE.test(s)
}
export const isUrgentTrend = (t: Trend) => URGENT.test(text(t)) && !INFRA.test([text(t), ...t.news.map(n => n.url)].join(' \n '))

// One row per search per month: the same search trending again next month is new.
export const trendFp = (t: Trend) => `trends:${(t.publishedAt ?? new Date().toISOString()).slice(0, 7)}:${crypto.createHash('sha1').update(t.title.toLowerCase().trim()).digest('hex').slice(0, 20)}`

export type TrendRunResult = { fetched: number; matched: Trend[]; stored: number; urgent: Trend[]; emailed: boolean; emailError: string | null }

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

// Reads the feed, stores new matches, and emails any new urgent ones. dry: nothing saved or sent.
export async function runTrends(db: SupabaseClient, { dry = false, feed }: { dry?: boolean; feed?: Trend[] } = {}): Promise<TrendRunResult> {
  const trends = feed ?? await fetchTrends()
  const matched = trends.filter(matchTrend)
  const rows = matched.map(t => ({
    fingerprint: trendFp(t), source: TRENDS_SOURCE, title: t.title, url: t.news[0]?.url ?? TRENDS_URL, published_at: t.publishedAt, status: 'new' as const,
    data: { traffic: t.traffic, news: t.news.slice(0, 3), urgent: isUrgentTrend(t) },
  }))
  if (dry) return { fetched: trends.length, matched, stored: 0, urgent: matched.filter(isUrgentTrend), emailed: false, emailError: null }

  // Rows already stored (or sent, or ignored) are left as they are: only new ones come back.
  let inserted: { fingerprint: string }[] = []
  if (rows.length) {
    const { data, error } = await db.from('trend_items').upsert(rows, { onConflict: 'fingerprint', ignoreDuplicates: true }).select('fingerprint')
    if (error) throw new Error(`trend_items: ${error.message}`)
    inserted = data ?? []
  }
  const fresh = new Set(inserted.map(r => r.fingerprint))
  const urgent = matched.filter(t => fresh.has(trendFp(t)) && isUrgentTrend(t))
  let emailed = false, emailError: string | null = null
  if (urgent.length) {
    const subject = `ProPilotLicence trends: ${urgent.length === 1 ? `"${urgent[0].title}" is trending` : `${urgent.length} urgent searches trending`} in India`
    const lines = urgent.flatMap(t => [`- ${t.title}${t.traffic ? ` (${t.traffic} searches)` : ''}`, ...t.news.slice(0, 3).map(n => `  ${n.source}: ${n.title}\n  ${n.url}`)])
    const textBody = ['Trending on Google in India now, about DGCA or a rule:', '', ...lines, '', "It's also in Monday's digest. Nothing is published."].join('\n')
    const html = `<div style="font-family:system-ui,sans-serif;font-size:14px;color:#1e293b;max-width:680px"><p>Trending on Google in India now, about DGCA or a rule:</p><ul style="padding-left:18px">${urgent.map(t => `<li style="margin-bottom:10px"><b>${esc(t.title)}</b>${t.traffic ? ` <span style="color:#64748b">(${esc(t.traffic)} searches)</span>` : ''}${t.news.slice(0, 3).map(n => `<br>${esc(n.source)}: <a href="${esc(n.url)}" style="color:#1d4ed8">${esc(n.title)}</a>`).join('')}</li>`).join('')}</ul><p style="color:#64748b;font-size:12px">It's also in Monday's digest. Nothing is published. <a href="${esc(TRENDS_URL)}" style="color:#64748b">Source: Google Trends, India</a></p></div>`
    try {
      await sendOwnerEmail({ subject, html, text: textBody })
      emailed = true
    } catch (e) {
      emailError = e instanceof Error ? e.message : String(e)
      // Not sent: forget the urgent rows so the next run stores and emails them again.
      await db.from('trend_items').delete().in('fingerprint', urgent.map(trendFp)).eq('status', 'new')
    }
  }
  return { fetched: trends.length, matched, stored: inserted.length, urgent, emailed, emailError }
}

// For the Monday digest: stored, unsent trends.
export type StoredTrend = { fingerprint: string; title: string; url: string | null; published_at: string | null; data: { traffic: string | null; news: TrendNews[]; urgent: boolean } }
export async function unsentTrends(db: SupabaseClient): Promise<StoredTrend[]> {
  const { data, error } = await db.from('trend_items').select('fingerprint, title, url, published_at, data').eq('source', TRENDS_SOURCE).eq('status', 'new').order('published_at', { ascending: false })
  if (error) throw new Error(`trend_items: ${error.message}`)
  return (data ?? []) as StoredTrend[]
}
