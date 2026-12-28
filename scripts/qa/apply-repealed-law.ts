// Applies the repealed-law rewrite of 29 Dec 2026 (scripts/qa/out/repealed-law/drafts.json):
//   77 questions rewritten to the Bharatiya Vayuyan Adhiniyam, 2024 / Niyam, 2026 (marked not yet
//   reviewed by a captain), 54 taken offline with a "repealed law: …" question_qa tag
//   (lib/qa/retired.ts), and unanswered copies of any of the 131 in unfinished free sessions
//   replaced with reviewed questions. Backs up every row it touches first.
//   node --import tsx scripts/qa/apply-repealed-law.ts            (dry: checks and prints the plan)
//   node --import tsx scripts/qa/apply-repealed-law.ts --apply
import fs from 'fs'
import { db } from './lib'

const APPLY = process.argv.includes('--apply')
const DRAFTS = 'scripts/qa/out/repealed-law/drafts.json'
const BACKUP = 'scripts/data/backup_repealed_law_20261229.json'
const NIYAM_BOOK = '294228e2-6a2b-41c1-b098-53fda68fc156'
const AIR_REGS = 'f27577f4-72cd-4f9b-9ec0-fedf966dd9d2'
const ACT_TITLE = 'Bharatiya Vayuyan Adhiniyam, 2024'
const BVN_TARGETS = ['a325e175', 'e9ed6c5d', '0d22ee75', '713b541f', 'f51096db', '3fc16aaf', 'ea28e3c7']

type Draft = {
  id: string; type: 'A' | 'B' | 'C'; question?: string; options?: Record<string, string>; answer?: string
  explanation?: string; book?: string; ref?: string; reason?: string; tags?: string[]; duplicate?: { of: string; recommend: string }
}
const tagFor = (x: Draft) =>
  x.duplicate?.recommend === 'take offline' ? 'repealed law: duplicate'
  : x.tags?.includes('needs CAR text') ? 'repealed law: needs CAR text'
  : x.tags?.includes('needs Annex 6 text') ? 'repealed law: needs Annex text'
  : 'repealed law: no match'

;(async () => {
  const sb = db()
  const drafts = Object.values(JSON.parse(fs.readFileSync(DRAFTS, 'utf8')) as Record<string, Draft>)
  const offline = drafts.filter(x => x.type === 'C' || x.duplicate?.recommend === 'take offline')
  const live = drafts.filter(x => !offline.includes(x))
  if (drafts.length !== 131 || live.length !== 77 || offline.length !== 54) throw new Error(`counts ${drafts.length}/${live.length}/${offline.length}`)

  // Full ids and current rows
  const prefixes = drafts.map(x => x.id)
  const all: Record<string, unknown>[] = []
  for (let from = 0; ; from += 1000) {
    const { data, error } = await sb.from('questions').select('*').eq('subject_id', AIR_REGS).range(from, from + 999)
    if (error) throw new Error(error.message)
    all.push(...data!); if (data!.length < 1000) break
  }
  const rowOf = new Map<string, Record<string, any>>()
  for (const p of prefixes) {
    const m = all.filter(q => (q.id as string).startsWith(p))
    if (m.length !== 1) throw new Error(`prefix ${p}: ${m.length} matches`)
    rowOf.set(p, m[0])
  }
  const ids = prefixes.map(p => rowOf.get(p)!.id as string)
  const inactive = ids.filter(id => ![...rowOf.values()].find(r => r.id === id)!.active)
  if (inactive.length) console.log('note: already inactive:', inactive.map(i => i.slice(0, 8)))

  const options: any[] = []; const qa: any[] = []
  for (let i = 0; i < ids.length; i += 100) {
    const [{ data: o, error: oe }, { data: q, error: qe }] = await Promise.all([
      sb.from('question_options').select('*').in('question_id', ids.slice(i, i + 100)),
      sb.from('question_qa').select('*').in('question_id', ids.slice(i, i + 100)),
    ])
    if (oe || qe) throw new Error((oe ?? qe)!.message)
    options.push(...o!); qa.push(...q!)
  }
  for (const x of live) {
    const id = rowOf.get(x.id)!.id
    const os = options.filter(o => o.question_id === id)
    if (os.length !== 4 || ['A', 'B', 'C', 'D'].some(l => os.filter(o => o.option_letter === l).length !== 1) || os.filter(o => o.is_correct).length !== 1)
      throw new Error(`${x.id}: options are not exactly A-D with one correct`)
  }

  // Duplicate targets: the question each duplicate copies must stay live.
  const liveIds = new Set(live.map(x => x.id))
  for (const x of offline.filter(x => x.duplicate?.recommend === 'take offline')) {
    const of = x.duplicate!.of
    if (of.startsWith('BVN26')) continue
    if (!liveIds.has(of.split(' ')[0])) throw new Error(`${x.id} duplicates ${of}, which is not staying live`)
  }
  const { data: bvnRows } = await sb.from('questions').select('id, active').eq('source_book_id', NIYAM_BOOK)
  for (const t of BVN_TARGETS) {
    const r = bvnRows!.find(b => b.id.startsWith(t))
    if (!r?.active) throw new Error(`BVN26 duplicate target ${t} is not active`)
  }

  // Unfinished free sessions holding any of the 131
  const { data: open } = await sb.from('sessions').select('*').is('ended_at', null).overlaps('question_ids', ids)
  const users = [...new Set((open ?? []).map(s => s.user_id))]
  const { data: profs } = users.length ? await sb.from('profiles').select('id, subscription_tier, subscription_expires_at').in('id', users) : { data: [] as any[] }
  const paid = (uid: string) => { const p = profs!.find(p => p.id === uid); return !!p?.subscription_tier && p.subscription_tier !== 'free' && (!p.subscription_expires_at || Date.parse(p.subscription_expires_at) > Date.now()) }
  const freeSessions = (open ?? []).filter(s => !paid(s.user_id))
  const sessionIds = freeSessions.map(s => s.id)
  const answers: { session_id: string; question_id: string }[] = []
  for (let i = 0; i < sessionIds.length; i += 100) {
    const { data } = await sb.from('session_answers').select('session_id, question_id').in('session_id', sessionIds.slice(i, i + 100))
    answers.push(...(data ?? []))
  }
  // Reviewed replacement pool, by subject and syllabus chapter
  const pool: { id: string; subject_id: string; syllabus_chapter_id: string | null }[] = []
  for (let from = 0; ; from += 1000) {
    const { data } = await sb.from('questions').select('id, subject_id, syllabus_chapter_id').eq('active', true).not('last_reviewed_at', 'is', null).range(from, from + 999)
    pool.push(...(data ?? [])); if ((data ?? []).length < 1000) break
  }
  const idSet = new Set(ids)
  const qById = new Map([...rowOf.values()].map(r => [r.id as string, r]))
  const sessionPlan = freeSessions.map(s => {
    const answered = new Set(answers.filter(a => a.session_id === s.id).map(a => a.question_id))
    const used = new Set<string>(s.question_ids)
    const swaps: [string, string][] = []
    const next = (s.question_ids as string[]).map(q => {
      if (!idSet.has(q) || answered.has(q)) return q
      const src = qById.get(q)!
      const cands = pool.filter(p => p.subject_id === src.subject_id && !used.has(p.id) && !idSet.has(p.id))
      const same = cands.filter(p => p.syllabus_chapter_id && p.syllabus_chapter_id === src.syllabus_chapter_id)
      const pick = (same.length ? same : cands)[0]
      if (!pick) return q
      used.add(pick.id); swaps.push([q, pick.id]); return pick.id
    })
    return { id: s.id, before: s.question_ids, after: next, swaps, keptAnswered: (s.question_ids as string[]).filter(q => idSet.has(q) && answered.has(q)).length }
  })
  const swapCount = sessionPlan.reduce((a, s) => a + s.swaps.length, 0)
  const unswappable = sessionPlan.reduce((a, s) => a + s.after.filter((q: string) => idSet.has(q)).length - s.keptAnswered, 0)

  console.log(JSON.stringify({
    update: live.length, offline: offline.length,
    offlineTags: offline.reduce((m: Record<string, number>, x) => (m[tagFor(x)] = (m[tagFor(x)] ?? 0) + 1, m), {}),
    freeSessions: freeSessions.length, unansweredReplaced: swapCount, answeredKept: sessionPlan.reduce((a, s) => a + s.keptAnswered, 0), unswappable,
    paidSessionsLeftAlone: (open ?? []).length - freeSessions.length,
  }, null, 1))
  if (!APPLY) { console.log('dry run: nothing written'); return }

  // 1. Backup
  fs.writeFileSync(BACKUP, JSON.stringify({ at: new Date().toISOString(), questions: [...rowOf.values()], options, question_qa: qa, sessions: freeSessions }, null, 1))
  console.log('backup:', BACKUP)

  // 2. The Adhiniyam source book (reused if it already exists)
  let { data: book } = await sb.from('source_books').select('id').eq('title', ACT_TITLE).eq('subject_id', AIR_REGS).maybeSingle()
  if (!book) {
    const { data, error } = await sb.from('source_books').insert({
      subject_id: AIR_REGS, title: ACT_TITLE, author: 'Ministry of Law and Justice, Government of India', edition: 'Act No. 16 of 2024',
      licence_types: ['CPL', 'ATPL'], sort_order: 0, countries: ['IN'], source_kind: 'legal',
    }).select('id').single()
    if (error) throw new Error(`source book: ${error.message}`)
    book = data
  }
  const actId = book!.id as string
  console.log('Adhiniyam source book:', actId)

  // 3. The 77: wording, options (the right answer stays on the row that was already correct, so
  //    past answers keep pointing at the correct option), source, and not yet captain-reviewed.
  const letterMap: Record<string, string> = {}
  for (const x of live) {
    const id = rowOf.get(x.id)!.id as string
    const os = options.filter(o => o.question_id === id)
    const oldKey = os.find(o => o.is_correct)!.option_letter as string
    const opts = { ...x.options! }
    if (x.answer !== oldKey) [opts[x.answer!], opts[oldKey]] = [opts[oldKey], opts[x.answer!]]
    letterMap[x.id] = oldKey
    const sourceBook = x.book!.startsWith('NEW:') ? actId : x.book!
    const { error } = await sb.from('questions').update({
      question_text: x.question, explanation: x.explanation, source_book_id: sourceBook, source_chapter: x.ref, source_page: null,
      citation_verified: true, last_reviewed_at: null, last_reviewed_by: null, chapter_id: null,
    }).eq('id', id)
    if (error) throw new Error(`${x.id}: ${error.message}`)
    for (const o of os) {
      const { error: oe } = await sb.from('question_options').update({ option_text: opts[o.option_letter], is_correct: o.option_letter === oldKey }).eq('id', o.id)
      if (oe) throw new Error(`${x.id} option ${o.option_letter}: ${oe.message}`)
    }
  }
  fs.writeFileSync('scripts/qa/out/repealed-law/applied_letters.json', JSON.stringify(letterMap))

  // 4. The 54: offline, tagged so nothing re-passes and reactivates them (lib/qa/retired.ts)
  for (const x of offline) {
    const id = rowOf.get(x.id)!.id as string
    const { error } = await sb.from('questions').update({ active: false }).eq('id', id)
    if (error) throw new Error(`${x.id}: ${error.message}`)
    const { data: hash } = await sb.rpc('qa_content_hash', { qid: id, qtext: rowOf.get(x.id)!.question_text })
    const detail = x.duplicate?.recommend === 'take offline' ? `duplicate of ${x.duplicate.of}` : x.reason ?? ''
    const { error: qe } = await sb.from('question_qa').upsert({
      question_id: id, status: 'fail', content_hash: hash, key_letter: options.find(o => o.question_id === id && o.is_correct)?.option_letter ?? null,
      blind_answer: null, blind_model: null, calc: null, reasons: [tagFor(x), detail], checked_at: new Date().toISOString(),
    })
    if (qe) throw new Error(`${x.id} qa: ${qe.message}`)
  }

  // 5. Unfinished free sessions
  for (const s of sessionPlan.filter(s => s.swaps.length)) {
    const { error } = await sb.from('sessions').update({ question_ids: s.after }).eq('id', s.id)
    if (error) throw new Error(`session ${s.id}: ${error.message}`)
  }
  fs.writeFileSync('scripts/qa/out/repealed-law/session_swaps.json', JSON.stringify(sessionPlan.filter(s => s.swaps.length).map(s => ({ id: s.id, swaps: s.swaps })), null, 1))

  // 6. Verify
  const { data: after } = await sb.from('questions').select('id, active, last_reviewed_at, source_book_id').in('id', ids)
  const { data: afterOpts } = await sb.from('question_options').select('question_id, is_correct').in('question_id', ids)
  const { data: afterQa } = await sb.from('question_qa').select('question_id, status, reasons').in('question_id', ids)
  const liveFull = new Set(live.map(x => rowOf.get(x.id)!.id as string))
  const problems: string[] = []
  for (const r of after!) {
    if (liveFull.has(r.id)) {
      if (!r.active) problems.push(`${r.id.slice(0, 8)} should be live`)
      if (r.last_reviewed_at) problems.push(`${r.id.slice(0, 8)} still marked reviewed`)
      if (afterOpts!.filter(o => o.question_id === r.id && o.is_correct).length !== 1) problems.push(`${r.id.slice(0, 8)} correct-option count`)
    } else {
      if (r.active) problems.push(`${r.id.slice(0, 8)} should be offline`)
      const q = afterQa!.find(q => q.question_id === r.id)
      if (!q || q.status !== 'fail' || !(q.reasons as string[])[0]?.startsWith('repealed law:')) problems.push(`${r.id.slice(0, 8)} missing tag`)
    }
  }
  const { count: onAct } = await sb.from('questions').select('id', { count: 'exact', head: true }).eq('source_book_id', actId).eq('active', true)
  console.log(JSON.stringify({ problems, activeOnAdhiniyamBook: onAct, sessionsUpdated: sessionPlan.filter(s => s.swaps.length).length }, null, 1))
})()
