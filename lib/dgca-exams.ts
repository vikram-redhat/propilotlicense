import { now } from '@/lib/niyam'
import raw from '@/lib/data/dgca-exam-sessions.json'

// DGCA exam sessions, venues and other dated updates, from lib/data/dgca-exam-sessions.json:
// DGCA's published calendar and the Pariksha notice board, kept current by hand after the
// notice check (app/api/cron/dgca-notices) emails what changed. The exam dates and results
// guides, the DGCA Updates hub, the updates bar and the dashboard card render from it (the
// last three through lib/dgca-updates.ts).
//
// Result notices live in the dgca_results table (lib/dgca-results.ts), which the notice check
// publishes to; the functions here take them as an argument. The file's `results` array is
// only the table's seed, and the fallback when the table can't be read. Likewise the last
// check's date comes from the notice check's log, with lastCheckedAgainstDGCA as the fallback.
//
// Everything in that file is public, so pages and the browser may import it. Details waiting
// for Captain Panel confirmation (fees, resit waiting period) are kept apart, in
// lib/data/dgca-exam-unverified.json, which nothing imports.

export type SessionType = 'regular' | 'olode' | 'fir_afir'

export type ExamSession = {
  id: string
  type: SessionType
  name: string
  examStart: string // YYYY-MM-DD
  examEnd: string
  portalOpen: string | null
  portalClose: string | null
}

export type ResultNotice = {
  session: string | null // ExamSession id (null: not matched to a session; such rows are hidden)
  label: string
  url: string
  noticeDate: string | null
  seenOn: string
  seenAt?: string // when the check first saw it (ISO, UTC); the data file's seed rows have only seenOn
  // 'auto': published by the notice check, so label is DGCA's notice title; pages name the
  // session from the data instead (resultSessionName) and keep the title as the link text.
  source?: 'auto' | 'manual'
}

export type ExamData = {
  lastCheckedAgainstDGCA: string
  source: string
  calendars: { year: number; status: 'published' | 'not_published'; url: string | null; note: string | null }[]
  sessions: ExamSession[]
  venues: { session: string; url: string; centres: { city: string; centre: string }[] }
  results: ResultNotice[]
  updates: DgcaUpdate[]
}

// Dated events that aren't exam sessions or results (rule changes). countdown: show the days
// to go while it's in the future (the updates bar and the dashboard card).
export type DgcaUpdate = { date: string; type: 'rule'; title: string; url: string; countdown?: boolean }

const data = raw as typeof raw & ExamData
export const DGCA_EXAMS: ExamData = {
  lastCheckedAgainstDGCA: data.lastCheckedAgainstDGCA,
  source: data.source,
  calendars: data.calendars,
  sessions: [...data.sessions].sort((a, b) => a.examStart.localeCompare(b.examStart)),
  venues: data.venues,
  results: data.results,
  updates: [...(data.updates as DgcaUpdate[])].sort((a, b) => a.date.localeCompare(b.date)),
}

// Sessions and calendars now live in Supabase (dgca_sessions, dgca_calendars; live rows only),
// loaded by lib/dgca-sessions.ts (server) or /api/dgca-sessions (the updates bar, in the
// browser), which put them here with setExamData before the helpers below run. Every reader
// gets the same live data, so sharing this one object is safe. Until the tables exist (or if
// they can't be read) the file's own sessions and calendars stay in place.
export const FILE_SESSIONS: ExamSession[] = [...DGCA_EXAMS.sessions]
export const FILE_CALENDARS: ExamData['calendars'] = [...DGCA_EXAMS.calendars]
export function setExamData(d: { sessions: ExamSession[]; calendars: ExamData['calendars'] }) {
  DGCA_EXAMS.sessions = [...d.sessions].sort((a, b) => a.examStart.localeCompare(b.examStart))
  DGCA_EXAMS.calendars = [...d.calendars].sort((a, b) => a.year - b.year)
}

export const SESSION_TYPE_LABEL: Record<SessionType, string> = {
  regular: 'Regular',
  olode: 'On-demand (OLODE)',
  fir_afir: 'FIR/AFIR oral',
}

// Today's date in India (YYYY-MM-DD): sessions and portal windows roll over at midnight IST.
export function todayInIndia(at: Date = now()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(at)
}

function parts(iso: string) {
  const [y, m, d] = iso.split('-').map(Number)
  return { y, m, d }
}
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

// "19 November 2026"
export function formatLongDate(iso: string): string {
  const { y, m, d } = parts(iso)
  return `${d} ${MONTHS_LONG[m - 1]} ${y}`
}

// "19 Nov 2026", or "19 Nov" without the year
export function formatShortDate(iso: string, withYear = true): string {
  const { y, m, d } = parts(iso)
  return `${d} ${MONTHS[m - 1]}${withYear ? ` ${y}` : ''}`
}

// "18–20 Nov 2026", "28 Nov – 2 Dec 2026", "29 Dec 2026 – 2 Jan 2027"
export function formatRange(start: string, end: string): string {
  const a = parts(start), b = parts(end)
  if (start === end) return formatShortDate(start)
  if (a.y !== b.y) return `${formatShortDate(start)} – ${formatShortDate(end)}`
  if (a.m !== b.m) return `${formatShortDate(start, false)} – ${formatShortDate(end)}`
  return `${a.d}–${b.d} ${MONTHS[b.m - 1]} ${b.y}`
}

// "15 to 19 December 2026", for running text
export function formatRangeLong(start: string, end: string): string {
  const a = parts(start), b = parts(end)
  if (a.y !== b.y) return `${formatLongDate(start)} to ${formatLongDate(end)}`
  if (a.m !== b.m) return `${a.d} ${MONTHS_LONG[a.m - 1]} to ${formatLongDate(end)}`
  return `${a.d} to ${formatLongDate(end)}`
}

export function portalStatus(s: ExamSession, today: string): string {
  if (!s.portalOpen || !s.portalClose) return 'Check the Pariksha notice board'
  if (today < s.portalOpen) return `Opens ${formatShortDate(s.portalOpen, false)}`
  if (today <= s.portalClose) return `Open until ${formatShortDate(s.portalClose, false)}`
  return 'Closed'
}

// The next sessions still to finish (examEnd today or later), soonest first.
export function upcomingSessions(today: string, type?: SessionType): ExamSession[] {
  return DGCA_EXAMS.sessions.filter(s => s.examEnd >= today && (!type || s.type === type))
}

export function sessionById(id: string): ExamSession | undefined {
  return DGCA_EXAMS.sessions.find(s => s.id === id)
}

// Calendar years: the current year in India (or the latest published one before it), and the
// year after it.
export function calendarYears(today: string) {
  const year = Number(today.slice(0, 4))
  const published = DGCA_EXAMS.calendars.filter(c => c.status === 'published' && c.year <= year).sort((a, b) => b.year - a.year)
  const current = published[0] ?? null
  const nextYear = (current?.year ?? year) + 1
  const next = DGCA_EXAMS.calendars.find(c => c.year === nextYear && c.status === 'published') ?? null
  return { current, next, nextYear }
}

export function sessionsInYear(year: number): ExamSession[] {
  return DGCA_EXAMS.sessions.filter(s => s.examStart.startsWith(`${year}-`))
}

// What a result is called on the pages: the session's name for one the notice check
// published, otherwise the label written by hand.
export function resultSessionName(r: ResultNotice): string {
  const s = r.source === 'auto' && r.session ? sessionById(r.session) : undefined
  if (!s) return r.label
  return s.type === 'regular' || s.type === 'olode' ? `${oralPrefix(r.label)}${s.name}` : s.name
}

// An oral result on a theory session ("Declaration of FC ATPL ORAL Result for Regular Session
// 03 of 2026") is named "ATPL oral, Regular Session 03 of 2026" (or "CPL oral, ...", or
// "Oral, ..." when the title names neither), so it isn't mistaken for the theory result.
// "without ORAL" is a theory result and gets no prefix.
const isOralTitle = (title: string) => /\boral\b/i.test(title) && !/\bwithout\s+oral\b/i.test(title)

function oralPrefix(title: string): string {
  if (!isOralTitle(title)) return ''
  const licence = title.match(/\b(ATPL|CPL)\b/i)?.[1]?.toUpperCase()
  return licence ? `${licence} oral, ` : 'Oral, '
}

// A written (theory) result: a Regular or OLODE session, not an oral (ATPL/CPL oral, FIR/AFIR).
export function isTheoryResult(r: ResultNotice): boolean {
  const s = r.session ? sessionById(r.session) : undefined
  return !!s && (s.type === 'regular' || s.type === 'olode') && !isOralTitle(r.label)
}

// Result notices, the one we saw most recently first.
export function latestResults(results: ResultNotice[]): ResultNotice[] {
  return [...results].sort((a, b) => (b.seenAt ?? b.seenOn).localeCompare(a.seenAt ?? a.seenOn))
}

// Sessions whose exams have started (so are finished or under way) and ended no more than
// 30 days ago, with no result notice yet. Older sessions' results will be out, even if the
// notice has already scrolled off DGCA's notice board.
export function awaitingResults(today: string, results: ResultNotice[]): ExamSession[] {
  const t = new Date(`${today}T00:00:00Z`)
  t.setUTCDate(t.getUTCDate() - 30)
  const cutoff = t.toISOString().slice(0, 10)
  const declared = new Set(results.map(r => r.session))
  return DGCA_EXAMS.sessions
    .filter(s => s.examStart <= today && s.examEnd >= cutoff && !declared.has(s.id))
    .sort((a, b) => b.examStart.localeCompare(a.examStart))
}

// The two guides that render from this data. Their dateModified (and sitemap lastmod) is the
// later of their registry updatedAt (an editorial change) and the last check against DGCA.
export const DGCA_EXAM_GUIDE_SLUGS: ReadonlySet<string> = new Set(['dgca-exam-dates', 'dgca-exam-results'])
export function dgcaExamGuideUpdatedAt(registryUpdatedAt: string, lastChecked: string): string {
  return registryUpdatedAt > lastChecked ? registryUpdatedAt : lastChecked
}

export function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}
