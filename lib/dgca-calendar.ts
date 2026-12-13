import type { ExamSession, SessionType } from '@/lib/dgca-exams'

// Reads DGCA's yearly "Programme of Examinations" PDF (as text) into exam sessions: CPL/ATPL
// Regular and OLODE sessions and FIR/AFIR orals. Other rows (FATA, AME and the like) are counted
// and listed, not parsed. Only the English table is read; the PDF repeats it in Hindi.
// Session ids and names follow lib/data/dgca-exam-sessions.json ("reg-01-2027",
// "Regular Session 01 of 2027"). Checked against DGCA's 2026 calendar: all 24 sessions match.

export type ParsedCalendar = {
  year: number
  sessions: ExamSession[]
  ignored: string[]          // rows that aren't pilot sessions (FATA, AME, …)
  unreadable: string[]       // rows that look like sessions but couldn't be read
}

const MONTHS: Record<string, number> = {
  jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12,
}
const month = (m: string) => MONTHS[m.slice(0, 3).toLowerCase()] ?? null
const iso = (y: number, m: number, d: number) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
const pad = (n: string | number) => String(n).padStart(2, '0')

const TYPES: { type: SessionType; re: RegExp; id: string; name: (n: string, y: number) => string }[] = [
  { type: 'regular', re: /^Regular\s+(?:Exam(?:ination)?|Session)\s+(\d{1,2})\s*(?:of|\/)\s*(\d{4})/i, id: 'reg', name: (n, y) => `Regular Session ${pad(n)} of ${y}` },
  { type: 'olode', re: /^OLO?DE?\s+(?:Exam(?:ination)?\s+)?Session\s+(\d{1,2})\s*(?:of|\/)\s*(\d{4})/i, id: 'olod', name: (n, y) => `OLODE Session ${pad(n)} of ${y}` },
  { type: 'fir_afir', re: /^(?:FIR\s*\/\s*AFIR|AFIR\s*\/\s*FIR)\s+(?:Oral\s+)?(?:Exam(?:ination)?\s+)?Session\s+(\d{1,2})\s*(?:of|\/)\s*(\d{4})/i, id: 'fir', name: (n, y) => `FIR/AFIR Oral Session ${pad(n)} of ${y}` },
]

// "21 - 23 Jan 2026", "10-14 March 2026", "28 Jan - 02 Feb 2027", "30 Dec 2026 - 01 Jan 2027"
const DATES = /(\d{1,2})(?:\s+([A-Za-z]{3,9})(?:\s+(\d{4}))?)?\s*[-–—]\s*(\d{1,2})\s+([A-Za-z]{3,9})\s+(\d{4})/

export function parseCalendarText(text: string, year: number): ParsedCalendar {
  // The English table ends where the Hindi one starts (the first Devanagari character).
  const english = text.split(/[ऀ-ॿ]/)[0]
  const flat = english.replace(/\s+/g, ' ')
  // Rows are numbered "1. … 2. …".
  const rows = flat.split(/\s(?=\d{1,2}\.\s)/).map(r => r.replace(/^\d{1,2}\.\s*/, '').trim()).filter(Boolean)
  const out: ParsedCalendar = { year, sessions: [], ignored: [], unreadable: [] }
  for (const row of rows.slice(1)) {             // rows[0] is the heading
    const t = TYPES.map(T => ({ T, m: row.match(T.re) })).find(x => x.m)
    if (!t?.m) {
      if (/session|exam/i.test(row)) out.ignored.push(row.slice(0, 120))
      continue
    }
    const [, num, y] = t.m
    const rest = row.slice(t.m[0].length)
    const d = rest.match(DATES)
    const endM = d && month(d[5]), startM = d && (d[2] ? month(d[2]) : endM)
    if (!d || !endM || !startM) { out.unreadable.push(row.slice(0, 120)); continue }
    const endY = Number(d[6]), startY = d[3] ? Number(d[3]) : startM > endM ? endY - 1 : endY
    out.sessions.push({
      id: `${t.T.id}-${pad(num)}-${y}`, type: t.T.type, name: t.T.name(num, Number(y)),
      examStart: iso(startY, startM, Number(d[1])), examEnd: iso(endY, endM, Number(d[4])),
      portalOpen: null, portalClose: null,
    })
  }
  out.sessions.sort((a, b) => a.examStart.localeCompare(b.examStart) || a.id.localeCompare(b.id))
  return out
}

// Checks before anything is drafted. Every failure is listed; none means the calendar can go
// to approval.
export function checkCalendar(p: ParsedCalendar): { ok: boolean; passed: string[]; failed: string[] } {
  const passed: string[] = [], failed: string[] = []
  const count = (type: SessionType) => p.sessions.filter(s => s.type === type).length
  const expect = (label: string, n: number, lo: number, hi: number) =>
    (n >= lo && n <= hi ? passed : failed).push(`${label}: ${n} (expected ${lo === hi ? lo : `${lo}–${hi}`})`)
  expect('Regular sessions', count('regular'), 3, 5)
  expect('OLODE sessions', count('olode'), 6, 10)
  expect('FIR/AFIR sessions', count('fir_afir'), 10, 14)
  const wrongYear = p.sessions.filter(s => !s.examStart.startsWith(`${p.year}-`) && !s.examEnd.startsWith(`${p.year}-`))
  ;(wrongYear.length ? failed : passed).push(wrongYear.length ? `Dates outside ${p.year}: ${wrongYear.map(s => s.name).join(', ')}` : `Every session is in ${p.year}`)
  const wrongName = p.sessions.filter(s => !s.id.endsWith(`-${p.year}`))
  if (wrongName.length) failed.push(`Sessions labelled with another year: ${wrongName.map(s => s.name).join(', ')}`)
  const backwards = p.sessions.filter(s => s.examStart > s.examEnd)
  ;(backwards.length ? failed : passed).push(backwards.length ? `Start after end: ${backwards.map(s => s.name).join(', ')}` : 'Every start is on or before its end')
  const overlaps: string[] = []
  for (const type of ['regular', 'olode', 'fir_afir'] as SessionType[]) {
    const list = p.sessions.filter(s => s.type === type)
    for (let i = 1; i < list.length; i++) if (list[i].examStart <= list[i - 1].examEnd) overlaps.push(`${list[i - 1].name} / ${list[i].name}`)
  }
  ;(overlaps.length ? failed : passed).push(overlaps.length ? `Overlapping sessions: ${overlaps.join('; ')}` : 'No overlaps within a type')
  const ids = new Set(p.sessions.map(s => s.id))
  if (ids.size !== p.sessions.length) failed.push('The same session appears twice')
  if (p.unreadable.length) failed.push(`Rows that couldn't be read: ${p.unreadable.join(' | ')}`)
  return { ok: failed.length === 0, passed, failed }
}
