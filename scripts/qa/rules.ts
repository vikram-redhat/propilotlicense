// Passages of the Bharatiya Vayuyan Niyam, 2026 and the Bharatiya Vayuyan Adhiniyam, 2024 for
// Air Regulations checks. The full Niyam is ~200k tokens, too much to send with every question,
// so each question gets the passages that best match it (BM25 over ~1,200-character windows):
// 8 from the Niyam and 2 from the Adhiniyam. Text comes from the PDFs in public/downloads,
// extracted to scripts/qa/out/rules/*.en.txt (English lines only).
import fs from 'fs'

type Passage = { source: string; text: string; tf: Map<string, number>; len: number }
const STOP = new Set('the a an of to in and or is are be by for on at with as that this which from it its was were has have not no than any such shall may under these those other who whom whose what when where how all each'.split(' '))
// Plurals folded ("aeroplanes" matches "aeroplane").
const tokens = (s: string) => (s.toLowerCase().match(/[a-z0-9]+/g) ?? []).filter(w => w.length > 1 && !STOP.has(w)).map(w => w.length > 4 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w)

// Each passage is labelled with the rule or First Schedule section it falls in, because the
// Niyam repeats near-identical paragraphs for each licence and aircraft type.
const SECTION_TITLE: Record<string, string> = {}
const FIXED: Record<string, string> = { C: 'PRIVATE PILOT’S LICENCE (AEROPLANES)' } // garbled in the PDF text
function labeller(text: string): (pos: number) => string {
  const marks: { pos: number; label: string }[] = []
  for (const m of text.matchAll(/SECTION ([A-Z])\b ([A-Z][A-Z’'() ]{4,90}?)(?= \d)/g)) if (!SECTION_TITLE[m[1]] || m[2].trim().length > SECTION_TITLE[m[1]].length) SECTION_TITLE[m[1]] = m[2].trim()
  Object.assign(SECTION_TITLE, FIXED)
  for (const m of text.matchAll(/SECTION ([A-Z])\b/g)) marks.push({ pos: m.index!, label: `First Schedule, Section ${m[1]}${SECTION_TITLE[m[1]] ? `: ${SECTION_TITLE[m[1]]}` : ''}` })
  const firstSchedule = marks.length ? marks[0].pos : Infinity
  for (const m of text.matchAll(/(?<= )(\d{1,3})\. ([A-Z][A-Za-z ,'’()-]{3,90}?)\.? ?[─–—-] /g)) if (m.index! < firstSchedule) marks.push({ pos: m.index!, label: `Rule ${m[1]}: ${m[2]}` })
  marks.sort((a, b) => a.pos - b.pos)
  // Page headers repeat earlier section names out of order; sections only run forwards.
  let cur = ''
  const kept = marks.filter(m => {
    const l = m.label.match(/^First Schedule, Section ([A-Z])/)?.[1]
    if (!l) return true
    if (l < cur) return false
    cur = l; return true
  })
  marks.length = 0; marks.push(...kept)
  return pos => { let l = ''; for (const m of marks) { if (m.pos > pos) break; l = m.label } return l }
}

function load(file: string, source: string): Passage[] {
  const text = fs.readFileSync(file, 'utf8').replace(/\s+/g, ' ')
  const label = labeller(text)
  const out: Passage[] = []
  for (let i = 0; i < text.length; i += 900) {
    const at = label(i + 600)
    const t = (at ? `[${at}] ` : '') + text.slice(i, i + 1200)
    const tf = new Map<string, number>(); const tk = [...tokens(t), ...Array(5).fill(tokens(at)).flat()]
    for (const w of tk) tf.set(w, (tf.get(w) ?? 0) + 1)
    out.push({ source, text: t, tf, len: tk.length })
  }
  return out
}

let corpora: { niyam: Passage[]; act: Passage[] } | null = null
function corpus() {
  corpora ??= {
    niyam: load('scripts/qa/out/rules/bharatiya-vayuyan-niyam-2026-gsr-957e.en.txt', 'Bharatiya Vayuyan Niyam, 2026'),
    act: load('scripts/qa/out/rules/bharatiya-vayuyan-adhiniyam-2024.en.txt', 'Bharatiya Vayuyan Adhiniyam, 2024'),
  }
  return corpora
}

function top(ps: Passage[], query: string, k: number): Passage[] {
  const q = [...new Set(tokens(query))]
  const N = ps.length, avg = ps.reduce((a, p) => a + p.len, 0) / N
  const df = new Map(q.map(w => [w, ps.filter(p => p.tf.has(w)).length]))
  const scored = ps.map(p => {
    let s = 0
    for (const w of q) {
      const f = p.tf.get(w); if (!f) continue
      const idf = Math.log(1 + (N - df.get(w)! + 0.5) / (df.get(w)! + 0.5))
      s += idf * (f * 2.2) / (f + 1.2 * (0.25 + 0.75 * p.len / avg))
    }
    return { p, s }
  }).sort((a, b) => b.s - a.s)
  // Skip overlapping neighbours of a passage already chosen.
  const chosen: Passage[] = []
  for (const { p } of scored) { if (chosen.length >= k) break; if (!chosen.some(c => c.text.slice(300, 600) && p.text.includes(c.text.slice(300, 600)))) chosen.push(p) }
  return chosen
}

// The Niyam writes numbers as words ("forty hours"): add the words to the query.
const ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ')
const TENS = ' ten twenty thirty forty fifty sixty seventy eighty ninety'.split(' ')
function words(n: number): string {
  if (n < 20) return ONES[n]
  if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? ' ' + ONES[n % 10] : '')
  if (n < 1000) return ONES[Math.floor(n / 100)] + ' hundred' + (n % 100 ? ' ' + words(n % 100) : '')
  return String(n)
}
// Licence abbreviations are spelled out in the Niyam.
const ABBR: Record<string, string> = { PPL: 'private pilot licence', CPL: 'commercial pilot licence', ATPL: 'airline transport pilot licence', SPL: 'student pilot licence', FRTOL: 'flight radio telephone operator licence', AME: 'aircraft maintenance engineer licence', FIR: 'flight information region', ATC: 'air traffic control', PIC: 'pilot-in-command', IR: 'instrument rating', DGCA: 'Director General' }
const withWords = (s: string) => s + ' ' + (s.match(/\b\d{1,3}\b/g) ?? []).map(d => words(Number(d))).join(' ') + ' ' + (s.match(/\b[A-Z]{2,5}\b/g) ?? []).map(a => ABBR[a] ?? '').join(' ')

export function rulesExcerpts(questionAndOptions: string): string {
  const { niyam, act } = corpus()
  const q = withWords(questionAndOptions)
  const parts = [...top(niyam, q, 8), ...top(act, q, 2)]
  return parts.map((p, i) => `[${i + 1}] ${p.source}: …${p.text}…`).join('\n\n')
}

export const RULES_NOTE = `India's current aviation law is the Bharatiya Vayuyan Adhiniyam, 2024 and the Bharatiya Vayuyan Niyam, 2026, which replaced the Aircraft Act, 1934 and the Aircraft Rules, 1937. Relevant passages from them are given with the question. Where the question is about Indian rules, answer from these passages and the current rules, not from the Aircraft Rules, 1937. Questions about ICAO Annexes or international practice are answered from those.`

// For tests: where the passage containing `needle` ranks for `query`, and its label.
export function debugRank(query: string, needle: string) {
  const { niyam } = corpus(); const q = withWords(query)
  const ranked = top(niyam, q, niyam.length)
  const i = ranked.findIndex(p => p.text.includes(needle))
  return { rank: i + 1, of: ranked.length, label: i >= 0 ? ranked[i].text.slice(0, 120) : null, top3: ranked.slice(0, 3).map(p => p.text.slice(0, 90)) }
}
