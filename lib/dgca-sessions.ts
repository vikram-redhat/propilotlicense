import { createHmac, timingSafeEqual } from 'crypto'
import { revalidatePath } from 'next/cache'
import type { SupabaseClient } from '@supabase/supabase-js'
import { createServiceClient } from '@/lib/supabase'
import { DGCA_EXAMS, FILE_CALENDARS, FILE_SESSIONS, setExamData, escapeHtml, formatRangeLong, type ExamData, type ExamSession, type SessionType } from '@/lib/dgca-exams'
import { checkCalendar, parseCalendarText, type ParsedCalendar } from '@/lib/dgca-calendar'
import { revalidateResultPages } from '@/lib/dgca-results'
import type { Notice } from '@/lib/dgca-notices'

// DGCA exam sessions and calendars in Supabase (scripts/migrate_dgca_sessions_20261213.sql):
//   dgca_sessions   one row per session; status 'live' (shown) or 'draft' (awaiting approval)
//   dgca_calendars  one row per year and status; calendar_status 'published' or 'not_published'
// Pages read live rows only, through refreshExamData(), which puts them in DGCA_EXAMS for the
// helpers in lib/dgca-exams.ts. Until the tables exist, or if they can't be read, the data
// file's sessions and calendars are used, as before.
//
// The notice check (app/api/cron/dgca-notices) drafts a new year's calendar from DGCA's PDF
// (processCalendarNotice) and emails a signed Approve / Reject link (app/api/dgca-calendar);
// it also copies portal dates from the banner onto live sessions (applyPortalBanners).

type SessionRow = {
  id: string; type: SessionType; name: string; exam_start: string; exam_end: string
  portal_open: string | null; portal_close: string | null; source: string; status: 'live' | 'draft'
}
type CalendarRow = { year: number; calendar_status: 'published' | 'not_published'; url: string | null; note: string | null; source: string; status: 'live' | 'draft' }

const toSession = (r: SessionRow): ExamSession => ({
  id: r.id, type: r.type, name: r.name, examStart: r.exam_start, examEnd: r.exam_end, portalOpen: r.portal_open, portalClose: r.portal_close,
})
const toCalendar = (r: CalendarRow): ExamData['calendars'][number] => ({ year: r.year, status: r.calendar_status, url: r.url, note: r.note })

export type ExamDataSource = 'database' | 'file'

export async function loadLiveExamData(db: SupabaseClient = createServiceClient()): Promise<{ sessions: ExamSession[]; calendars: ExamData['calendars']; source: ExamDataSource }> {
  const file = { sessions: FILE_SESSIONS, calendars: FILE_CALENDARS, source: 'file' as const }
  try {
    const [s, c] = await Promise.all([
      db.from('dgca_sessions').select('*').eq('status', 'live'),
      db.from('dgca_calendars').select('*').eq('status', 'live'),
    ])
    if (s.error || c.error) throw new Error((s.error ?? c.error)!.message)
    if (!s.data?.length) return file
    return { sessions: (s.data as SessionRow[]).map(toSession), calendars: (c.data as CalendarRow[]).map(toCalendar), source: 'database' }
  } catch (e) {
    console.error('[dgca-sessions] using the data file:', e instanceof Error ? e.message : e)
    return file
  }
}

// Call at the start of anything that shows sessions or calendars.
export async function refreshExamData(db?: SupabaseClient) {
  const d = await loadLiveExamData(db)
  setExamData(d)
  return d
}

// Every page that shows sessions, calendars or portal dates, and the bar's data routes.
export function revalidateSessionPages() {
  revalidateResultPages(true)  // results guide, /dgca-updates, /api/dgca-results, exam dates, sitemap
  revalidatePath('/api/dgca-sessions')
}

// ── Calendar notices ─────────────────────────────────────────────────────────

// A calendar notice: its title has a year and any of calendar, schedule, programme or program
// (any case, singular or plural; "Tentative Schedule" included), e.g. "Exam Calendar 2027",
// "Programme of Examinations - 2027", "Tentative Schedules 2027". With several years in the
// title, the latest. A match that turns out not to be a calendar fails the checks, and the
// email still gives its PDF link.
export function calendarNoticeYear(title: string): number | null {
  if (!/\b(calendars?|schedules?|programmes?|programs?)\b/i.test(title)) return null
  const years = [...title.matchAll(/\b(20\d\d)\b/g)].map(m => Number(m[1]))
  return years.length ? Math.max(...years) : null
}

async function pdfText(url: string): Promise<string> {
  const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; ProPilotLicence notice check)' }, signal: AbortSignal.timeout(30_000), cache: 'no-store' })
  if (!res.ok) throw new Error(`PDF download: HTTP ${res.status}`)
  const buf = Buffer.from(await res.arrayBuffer())
  if (buf.subarray(0, 4).toString() !== '%PDF') throw new Error('the link did not return a PDF')
  // pdf-parse 1.1.1 from its lib path: the only PDF library that works on Vercel here.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const pdfParse = require('pdf-parse/lib/pdf-parse') as (b: Buffer) => Promise<{ text: string }>
  return (await pdfParse(buf)).text
}

export type CalendarOutcome = {
  year: number; url: string; status: 'drafted' | 'failed' | 'skipped'
  reason?: string; parsed?: ParsedCalendar; checks?: { passed: string[]; failed: string[] }; emailed?: boolean
}

// A new calendar notice: download, parse, check, draft, and email for approval. Nothing is
// drafted unless every check passes. `relabel` is for test runs only ("2026:2027": read the
// 2026 PDF as if it were 2027's).
export async function processCalendarNotice(db: SupabaseClient, notice: Notice, opts: { dry: boolean; test: boolean; relabel?: [string, string]; send: (e: { subject: string; html: string; text: string }) => Promise<void> }): Promise<CalendarOutcome | null> {
  const year = calendarNoticeYear(notice.title)
  if (!year || !notice.url) return null
  const out: CalendarOutcome = { year, url: notice.url, status: 'skipped' }
  if (DGCA_EXAMS.calendars.some(c => c.year === year && c.status === 'published')) return { ...out, reason: `the ${year} calendar is already published` }
  const { data: drafts } = await db.from('dgca_sessions').select('id').eq('status', 'draft').like('id', `%-${year}`).limit(1)
  if (drafts?.length) return { ...out, reason: `${year} drafts are already waiting for approval` }

  let parsed: ParsedCalendar
  try {
    let text = await pdfText(notice.url)
    if (opts.relabel) text = text.split(opts.relabel[0]).join(opts.relabel[1])
    parsed = parseCalendarText(text, year)
  } catch (e) {
    out.status = 'failed'; out.reason = e instanceof Error ? e.message : String(e)
    if (!opts.dry) { await opts.send(calendarFailedEmail(out, opts.test)).catch(() => {}); out.emailed = true }
    return out
  }
  const checks = checkCalendar(parsed)
  Object.assign(out, { parsed, checks: { passed: checks.passed, failed: checks.failed } })
  if (!checks.ok) {
    out.status = 'failed'; out.reason = checks.failed.join('; ')
    if (!opts.dry) { await opts.send(calendarFailedEmail(out, opts.test)).catch(() => {}); out.emailed = true }
    return out
  }
  if (opts.dry) return { ...out, status: 'drafted', reason: 'dry run: nothing saved' }

  const live = new Set(DGCA_EXAMS.sessions.map(s => s.id))
  const clash = parsed.sessions.filter(s => live.has(s.id))
  if (clash.length) {
    out.status = 'failed'; out.reason = `sessions already live: ${clash.map(s => s.id).join(', ')}`
    await opts.send(calendarFailedEmail(out, opts.test)).catch(() => {}); out.emailed = true
    return out
  }
  const source = opts.test ? 'test' : 'auto'
  const { error: se } = await db.from('dgca_sessions').insert(parsed.sessions.map(s => ({
    id: s.id, type: s.type, name: s.name, exam_start: s.examStart, exam_end: s.examEnd, portal_open: null, portal_close: null, source, status: 'draft',
  })))
  if (se) { out.status = 'failed'; out.reason = `saving drafts: ${se.message}`; await opts.send(calendarFailedEmail(out, opts.test)).catch(() => {}); out.emailed = true; return out }
  const { error: ce } = await db.from('dgca_calendars').upsert({ year, calendar_status: 'published', url: notice.url, note: 'DGCA says the dates are tentative and may change for gazetted holidays or festivals.', source, status: 'draft' }, { onConflict: 'year,status' })
  if (ce) { out.status = 'failed'; out.reason = `saving the calendar draft: ${ce.message}`; await opts.send(calendarFailedEmail(out, opts.test)).catch(() => {}); out.emailed = true; return out }
  out.status = 'drafted'
  await opts.send(calendarApprovalEmail(out, opts.test)).catch(e => { out.reason = `email failed: ${e instanceof Error ? e.message : e}` })
  out.emailed = true
  return out
}

// ── Approve / Reject ─────────────────────────────────────────────────────────

const SITE = 'https://www.propilotlicence.com'
export const CALENDAR_LINK_DAYS = 7
export type CalendarAction = 'approve' | 'reject'

function sign(action: CalendarAction, year: number, exp: number): string {
  const secret = process.env.CRON_SECRET
  if (!secret) throw new Error('CRON_SECRET is not set')
  return createHmac('sha256', secret).update(`dgca-calendar:${action}:${year}:${exp}`).digest('base64url')
}
export function calendarActionLink(action: CalendarAction, year: number, exp = Math.floor(Date.now() / 1000) + CALENDAR_LINK_DAYS * 86400): string {
  return `${SITE}/api/dgca-calendar?${new URLSearchParams({ action, year: String(year), exp: String(exp), sig: sign(action, year, exp) })}`
}
export function verifyCalendarAction(action: CalendarAction, year: number, exp: number, sig: string): 'ok' | 'expired' | 'bad' {
  let expected: Buffer
  try { expected = Buffer.from(sign(action, year, exp)) } catch { return 'bad' }
  const given = Buffer.from(sig)
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return 'bad'
  return exp * 1000 < Date.now() ? 'expired' : 'ok'
}

export async function draftSessions(db: SupabaseClient, year: number): Promise<{ sessions: ExamSession[]; calendar: CalendarRow | null; test: boolean }> {
  const [{ data: s }, { data: c }] = await Promise.all([
    db.from('dgca_sessions').select('*').eq('status', 'draft').like('id', `%-${year}`),
    db.from('dgca_calendars').select('*').eq('status', 'draft').eq('year', year).maybeSingle(),
  ])
  const rows = (s ?? []) as SessionRow[]
  return { sessions: rows.map(toSession).sort((a, b) => a.examStart.localeCompare(b.examStart)), calendar: (c as CalendarRow | null) ?? null, test: rows.some(r => r.source === 'test') }
}

export async function approveCalendar(db: SupabaseClient, year: number): Promise<number> {
  const { data, error } = await db.from('dgca_sessions').update({ status: 'live', updated_at: new Date().toISOString() })
    .eq('status', 'draft').like('id', `%-${year}`).select('id')
  if (error) throw new Error(error.message)
  const { data: draft } = await db.from('dgca_calendars').select('*').eq('status', 'draft').eq('year', year).maybeSingle()
  if (draft) {
    await db.from('dgca_calendars').delete().eq('status', 'live').eq('year', year)
    const { error: ce } = await db.from('dgca_calendars').update({ status: 'live', calendar_status: 'published' }).eq('status', 'draft').eq('year', year)
    if (ce) throw new Error(ce.message)
  }
  revalidateSessionPages()
  return data?.length ?? 0
}

export async function rejectCalendar(db: SupabaseClient, year: number): Promise<number> {
  const { data, error } = await db.from('dgca_sessions').delete().eq('status', 'draft').like('id', `%-${year}`).select('id')
  if (error) throw new Error(error.message)
  await db.from('dgca_calendars').delete().eq('status', 'draft').eq('year', year)
  return data?.length ?? 0
}

// ── Emails ───────────────────────────────────────────────────────────────────

const TYPE_HEADING: Record<SessionType, string> = { regular: 'Regular', olode: 'On-demand (OLODE)', fir_afir: 'FIR/AFIR orals' }
const wrap = (title: string, body: string) => `<!doctype html><html><body style="margin:0;padding:24px 16px;background:#f7f8fc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0d1117;">
<div style="max-width:640px;margin:0 auto;background:#fff;border:1px solid #e2e4ea;border-radius:12px;padding:24px;font-size:14px;line-height:1.55;">
<h1 style="font-size:18px;margin:0 0 12px;">${escapeHtml(title)}</h1>${body}</div></body></html>`

function sessionTables(sessions: ExamSession[]): { html: string; text: string } {
  const groups = (['regular', 'olode', 'fir_afir'] as SessionType[]).map(t => ({ t, list: sessions.filter(s => s.type === t) })).filter(g => g.list.length)
  return {
    html: groups.map(g => `<h2 style="font-size:15px;margin:16px 0 6px;">${TYPE_HEADING[g.t]} (${g.list.length})</h2><table style="border-collapse:collapse;width:100%;font-size:13px;">${g.list.map(s => `<tr style="border-top:1px solid #e2e4ea;"><td style="padding:4px 8px 4px 0;">${escapeHtml(s.name)}</td><td style="padding:4px 0;">${escapeHtml(formatRangeLong(s.examStart, s.examEnd))}</td></tr>`).join('')}</table>`).join(''),
    text: groups.map(g => [`${TYPE_HEADING[g.t]} (${g.list.length})`, ...g.list.map(s => `  ${s.name}: ${formatRangeLong(s.examStart, s.examEnd)}`)].join('\n')).join('\n\n'),
  }
}

function calendarApprovalEmail(o: CalendarOutcome, test: boolean) {
  const sessions = o.parsed!.sessions
  const t = sessionTables(sessions)
  const approve = calendarActionLink('approve', o.year), reject = calendarActionLink('reject', o.year)
  const subject = `${test ? '[TEST] ' : ''}DGCA ${o.year} calendar: ${sessions.length} sessions ready to publish`
  const btn = (href: string, label: string, primary: boolean) => `<a href="${escapeHtml(href)}" style="display:inline-block;margin:0 8px 8px 0;padding:8px 16px;border-radius:6px;text-decoration:none;font-weight:600;${primary ? 'background:#1a4fc4;color:#fff;' : 'border:1px solid #c9d3ea;color:#185FA5;'}">${label}</a>`
  const html = wrap(subject, `${test ? '<p style="color:#a3261a;"><strong>Test run:</strong> a test notice and a relabelled PDF. Approve or reject it, then clean up.</p>' : ''}
<p>DGCA has posted its ${o.year} exam calendar. We read ${sessions.length} pilot sessions from it${o.parsed!.ignored.length ? `, and ignored ${o.parsed!.ignored.length} other row${o.parsed!.ignored.length === 1 ? '' : 's'} (${escapeHtml(o.parsed!.ignored.map(r => r.slice(0, 30)).join('; '))})` : ''}. Nothing is on the site until you approve.</p>
<p><a href="${escapeHtml(o.url)}" style="color:#185FA5;">DGCA's ${o.year} calendar (PDF)</a></p>
<h2 style="font-size:15px;margin:16px 0 6px;">Checks passed</h2><ul style="margin:0;padding-left:18px;">${o.checks!.passed.map(p => `<li>${escapeHtml(p)}</li>`).join('')}</ul>
${t.html}
<p style="margin-top:18px;">${btn(approve, 'Approve and publish', true)}${btn(reject, 'Reject', false)}</p>
<p style="color:#6b7080;font-size:12px;">No login needed. Each link opens a page with a button to confirm; links work for ${CALENDAR_LINK_DAYS} days.</p>`)
  const text = [subject, '', `DGCA's ${o.year} calendar: ${o.url}`, '', 'Checks passed:', ...o.checks!.passed.map(p => `- ${p}`), '', t.text, '', `Approve: ${approve}`, `Reject: ${reject}`, `(No login needed; links work for ${CALENDAR_LINK_DAYS} days.)`].join('\n')
  return { subject, html, text }
}

function calendarFailedEmail(o: CalendarOutcome, test: boolean) {
  const subject = `${test ? '[TEST] ' : ''}DGCA ${o.year} calendar: couldn't be read automatically`
  const parsedTable = o.parsed?.sessions.length ? sessionTables(o.parsed.sessions) : null
  const html = wrap(subject, `<p>DGCA has posted its ${o.year} exam calendar, but it couldn't be published automatically, so <strong>nothing was drafted</strong>. Add the sessions by hand.</p>
<p><a href="${escapeHtml(o.url)}" style="color:#185FA5;">DGCA's ${o.year} calendar (PDF)</a></p>
<p><strong>What failed:</strong></p><ul style="padding-left:18px;">${(o.checks?.failed.length ? o.checks.failed : [o.reason ?? 'unknown']).map(f => `<li>${escapeHtml(f)}</li>`).join('')}</ul>
${parsedTable ? `<p style="margin-top:16px;"><strong>What was read</strong> (for reference):</p>${parsedTable.html}` : ''}`)
  const text = [subject, '', 'Nothing was drafted. Add the sessions by hand.', o.url, '', 'What failed:', ...(o.checks?.failed.length ? o.checks.failed : [o.reason ?? 'unknown']).map(f => `- ${f}`), ...(parsedTable ? ['', 'What was read:', parsedTable.text] : [])].join('\n')
  return { subject, html, text }
}

export function calendarDecisionEmail(year: number, action: CalendarAction, count: number, test: boolean) {
  const subject = `${test ? '[TEST] ' : ''}DGCA ${year} calendar ${action === 'approve' ? 'published' : 'rejected'}`
  const line = action === 'approve'
    ? `The ${year} calendar is live: ${count} sessions are on the exam dates page, /dgca-updates and the updates bar.${test ? '' : ' IndexNow was pinged.'}`
    : `The ${year} calendar drafts were deleted (${count} sessions). Update the sessions by hand.`
  return { subject, text: line, html: wrap(subject, `<p>${escapeHtml(line)}</p>`) }
}

// ── Portal banners ───────────────────────────────────────────────────────────

// "FC Exam portal opening and closing dates - Session(REGULAR 01 OF 2027) 01-02-2027 To 15-02-2027"
const BANNER = /Session\s*\(\s*([A-Z/ ]+?)\s+(\d{1,2})\s+OF\s+(20\d\d)\s*\)\s*(\d{2})-(\d{2})-(20\d\d)\s*To\s*(\d{2})-(\d{2})-(20\d\d)/i
const BANNER_TYPE: [RegExp, string][] = [[/^REGULAR/i, 'reg'], [/^OLO?DE?\b/i, 'olod'], [/^(FIR\s*\/?\s*AFIR|AFIR\s*\/?\s*FIR)/i, 'fir']]

export type PortalBanner = { title: string; sessionId: string | null; open: string; close: string; label: string }
export function parsePortalBanner(title: string): PortalBanner | null {
  const m = title.match(BANNER)
  if (!m) return null
  const [, label, num, year, d1, m1, y1, d2, m2, y2] = m
  const prefix = BANNER_TYPE.find(([re]) => re.test(label.trim()))?.[1]
  return { title, label: label.trim(), sessionId: prefix ? `${prefix}-${num.padStart(2, '0')}-${year}` : null, open: `${y1}-${m1}-${d1}`, close: `${y2}-${m2}-${d2}` }
}

export type PortalOutcome = { updated: { banner: PortalBanner; name: string; was: string }[]; unmatched: PortalBanner[]; note?: string }

// Every banner entry, every run: a matching live session gets the banner's portal dates (only
// written when they differ); anything else (FDEG, SFE, an unknown session) is listed.
export async function applyPortalBanners(db: SupabaseClient, notices: Notice[], dataSource: ExamDataSource, dry: boolean): Promise<PortalOutcome> {
  const out: PortalOutcome = { updated: [], unmatched: [] }
  for (const n of notices) {
    if (n.board !== 'banner') continue
    const b = parsePortalBanner(n.title)
    if (!b) continue
    const s = b.sessionId ? DGCA_EXAMS.sessions.find(x => x.id === b.sessionId) : undefined
    if (!s) { out.unmatched.push(b); continue }
    if (s.portalOpen === b.open && s.portalClose === b.close) continue
    if (dataSource !== 'database') { out.unmatched.push(b); out.note = 'The sessions are still read from the data file (dgca_sessions is empty or missing), so portal dates are not updated automatically.'; continue }
    if (!dry) {
      const { error } = await db.from('dgca_sessions').update({ portal_open: b.open, portal_close: b.close, updated_at: new Date().toISOString() }).eq('id', s.id).eq('status', 'live')
      if (error) { out.unmatched.push(b); out.note = `Updating portal dates failed: ${error.message}`; continue }
    }
    out.updated.push({ banner: b, name: s.name, was: s.portalOpen ? `${s.portalOpen} to ${s.portalClose}` : 'none' })
    s.portalOpen = b.open; s.portalClose = b.close
  }
  if (out.updated.length && !dry) revalidateSessionPages()
  return out
}
