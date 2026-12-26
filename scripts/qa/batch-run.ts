// Run a QA prompt over many questions through the Message Batches API (half price) with a hard
// spending cap. Questions go in chunks; after each chunk ends, its actual cost (from the usage
// on every result) is added up, and the next chunk is submitted only if spend so far plus a
// pessimistic estimate for that chunk stays under the cap. State is saved after every step, so
// a rerun resumes.
//
//   node --import tsx scripts/qa/batch-run.ts blind   --model claude-sonnet-5-6 --cap 50 [--chunk 2500] [--est 0.0031] [--exclude-subject "Air Regulations"]
//   node --import tsx scripts/qa/batch-run.ts resolve --model claude-opus-5-6   --cap 15 --ids <file.json> --from <blind run name>
// Run it with node --import tsx (one process, no npx/tsx wrapper). It writes its PID to
// scripts/qa/out/<run>.pid; stop it with: kill $(cat scripts/qa/out/<run>.pid)
//
// blind:   answers every active question without the key (as blind-check.ts).
// resolve: for each question the blind run disputed, judges the key with everything in view
//          (key, explanation, the blind answer and its reasoning).
import fs from 'fs'
import Anthropic from '@anthropic-ai/sdk'
import { activeBank, claude, cost, logCall, questionsByIds, textOf, type Q } from './lib'
import { rulesExcerpts, RULES_NOTE } from './rules'

const arg = (k: string, d?: string) => process.argv.includes(k) ? process.argv[process.argv.indexOf(k) + 1] : d
const mode = process.argv[2] as 'blind' | 'resolve'
const MODEL = arg('--model')!
const CAP = Number(arg('--cap'))
const CHUNK = Number(arg('--chunk', '2500'))
if (!MODEL || !CAP || !['blind', 'resolve'].includes(mode)) throw new Error('usage: batch-run.ts blind|resolve --model <id> --cap <usd>')
const TAG = arg('--tag')
const RUN = (mode === 'blind' ? `batch-blind-${MODEL}` : `batch-resolve-${MODEL}`) + (TAG ? `-${TAG}` : '')
// --no-rules: Air Regulations questions go without passages, with an extra choice G ("needs
// Indian law text"), so those can be re-run with passages.
const NO_RULES = process.argv.includes('--no-rules')
const STATE = `scripts/qa/out/${RUN}.state.json`
const OUT = `scripts/qa/out/${RUN}.jsonl`

const BLIND_SYSTEM = `You are an experienced airline captain and DGCA ground instructor answering a DGCA (India) CPL/ATPL exam question. Work it out yourself; no answer key is given.
Choose the single correct option. If no option is correct, answer E. If more than one option is fully correct as written, answer F. For a calculation, do it carefully with standard DGCA exam conventions (27 or 30 ft per hPa, ISA 15°C and 1.98 or 2°C per 1,000 ft, 120 ft per °C for density altitude) and choose the closest option only if it is close enough to be the intended answer.`
const BLIND_SCHEMA = { type: 'object', additionalProperties: false, required: ['answer', 'confidence', 'reason'], properties: { answer: { type: 'string', enum: NO_RULES ? ['A', 'B', 'C', 'D', 'E', 'F', 'G'] : ['A', 'B', 'C', 'D', 'E', 'F'] }, confidence: { type: 'string', enum: ['high', 'medium', 'low'] }, reason: { type: 'string' } } }

const RESOLVE_SYSTEM = `You are the senior examiner resolving a dispute about a DGCA (India) CPL/ATPL exam question. You see the question, its options, the answer key, the explanation written for the key, and an independent answer from another examiner who disagreed, with their reasoning.
Decide, on the aviation facts and the standard DGCA syllabus, whether the key is right. India's current rules are the Bharatiya Vayuyan Adhiniyam, 2024 and the Bharatiya Vayuyan Niyam, 2026 (which replaced the Aircraft Act 1934 and Aircraft Rules 1937); for regulation questions, figures from the old rules are not grounds to dispute a key that matches the new ones. Do any calculation yourself.
Verdicts: key_correct (the key is right and the dispute fails), key_wrong (another single option is correct: give it), none_correct, multiple_correct, ambiguous (the question can't be answered reliably as written), cannot_verify (needs a type-specific manual you can't recall with confidence).`
const RESOLVE_SCHEMA = { type: 'object', additionalProperties: false, required: ['verdict', 'correct_option', 'confidence', 'reason'], properties: { verdict: { type: 'string', enum: ['key_correct', 'key_wrong', 'none_correct', 'multiple_correct', 'ambiguous', 'cannot_verify'] }, correct_option: { type: 'string', enum: ['A', 'B', 'C', 'D', 'none'] }, confidence: { type: 'string', enum: ['high', 'medium', 'low'] }, reason: { type: 'string' } } }

type State = { submitted: { batch: string; ids: string[]; usd: number | null; rules?: boolean }[]; spent: number; stoppedByCap?: boolean }

const listing = (q: Q) => q.options.map(o => `${o.l}. ${o.t}`).join('\n')

// Air Regulations questions are sent with matching passages of the Niyam and Adhiniyam
// (scripts/qa/rules.ts), so they're judged on the current rules.
const AR = 'Air Regulations'
const rulesBlock = (q: Q) => q.subject === AR && !NO_RULES ? `\n\nPassages from India's current aviation law (for reference):\n${rulesExcerpts(`${q.question_text} ${q.options.map(o => o.t).join(' ')}`)}` : ''
const NEEDS_LAW = `If answering correctly depends on India's own aviation law (the Bharatiya Vayuyan Adhiniyam or Niyam, the Aircraft Rules, CARs, DGCA licensing, or penalties), answer G ("needs Indian law text") instead of guessing.`
const systemFor = (base: string, q: Q) => q.subject !== AR ? base : NO_RULES ? `${base}\n\n${NEEDS_LAW}` : `${base}\n\n${RULES_NOTE}`

function request(q: Q, prior?: { answer: string; reason: string }) {
  const key = q.options.find(o => o.c)!.l
  if (mode === 'blind') return { model: MODEL, max_tokens: 16000, system: systemFor(BLIND_SYSTEM, q), output_config: { effort: 'high' as const, format: { type: 'json_schema' as const, schema: BLIND_SCHEMA } }, messages: [{ role: 'user' as const, content: `${q.question_text}\n\n${listing(q)}\nE. None of these is correct\nF. More than one option is correct${NO_RULES && q.subject === AR ? '\nG. Needs Indian law text' : ''}${rulesBlock(q)}` }] }
  const theirs = prior!.answer === 'E' ? 'none of the options is correct' : prior!.answer === 'F' ? 'more than one option is correct' : `option ${prior!.answer}`
  return { model: MODEL, max_tokens: 16000, system: systemFor(RESOLVE_SYSTEM, q), output_config: { effort: 'high' as const, format: { type: 'json_schema' as const, schema: RESOLVE_SCHEMA } }, messages: [{ role: 'user' as const, content: `Question: ${q.question_text}\n\n${listing(q)}\n\nAnswer key: ${key}\nExplanation for the key: ${q.explanation ?? '(none)'}\n\nThe other examiner answered ${theirs}. Their reasoning: ${prior!.reason}${rulesBlock(q)}` }] }
}

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms))
const PIDFILE = `scripts/qa/out/${RUN}.pid`
if (fs.existsSync(PIDFILE)) { const old = Number(fs.readFileSync(PIDFILE, 'utf8')); try { process.kill(old, 0); throw new Error(`already running as PID ${old}`) } catch (e) { if (String(e).includes('already running')) throw e } }
fs.writeFileSync(PIDFILE, String(process.pid))
const cleanup = () => { try { fs.unlinkSync(PIDFILE) } catch { /* gone */ } }
process.on('exit', cleanup)
for (const sig of ['SIGTERM', 'SIGINT', 'SIGHUP'] as const) process.on(sig, () => { console.error(`stopped by ${sig}; state saved, rerun to resume`); process.exit(130) })

;(async () => {
  const state: State = fs.existsSync(STATE) ? JSON.parse(fs.readFileSync(STATE, 'utf8')) : { submitted: [], spent: 0 }
  const save = () => fs.writeFileSync(STATE, JSON.stringify(state, null, 1))
  const exclude = arg('--exclude-subject')
  const only = arg('--only-ids')
  let bank = mode === 'resolve'
    ? await questionsByIds(JSON.parse(fs.readFileSync(arg('--ids')!, 'utf8')))
    : (await activeBank()).filter(q => q.options.length === 4 && q.options.filter(o => o.c).length === 1)
  if (exclude) bank = bank.filter(q => q.subject !== exclude)
  if (only) { const keep = new Set(JSON.parse(fs.readFileSync(only, 'utf8')) as string[]); bank = bank.filter(q => keep.has(q.id)) }
  const byId = new Map(bank.map(q => [q.id, q]))

  let items: { q: Q; prior?: { answer: string; reason: string } }[]
  if (mode === 'blind') items = bank.map(q => ({ q }))
  else {
    const from = (arg('--from')!).split(',').map(f => `scripts/qa/out/batch-blind-${f}.jsonl`)
    items = from.flatMap(f => fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l))).filter(r => !r.superseded && !r.error && !r.agree && !r.needsLaw && r.answer !== 'refused' && byId.has(r.id)).map(r => ({ q: byId.get(r.id)!, prior: { answer: r.answer, reason: r.reason } }))
  }
  // Air Regulations questions from a chunk sent before the rules passages were added don't
  // count: they're sent again with the passages.
  const done = new Set(state.submitted.flatMap(s => s.rules || TAG ? s.ids : s.ids.filter(id => byId.get(id)?.subject !== AR)))
  const todo = items.filter(i => !done.has(i.q.id))
  console.error(`${RUN}: ${items.length} questions, ${todo.length} to go, $${state.spent.toFixed(2)} spent so far, cap $${CAP}`)

  // Collect a finished batch: write each result and add its actual cost.
  async function collect(entry: State['submitted'][number]) {
    for (;;) {
      const b = await claude.messages.batches.retrieve(entry.batch)
      if (b.processing_status === 'ended') break
      await sleep(30_000)
    }
    let usd = 0, inTok = 0, outTok = 0
    for await (const r of await claude.messages.batches.results(entry.batch)) {
      if (r.result.type !== 'succeeded') { fs.appendFileSync(OUT, JSON.stringify({ id: r.custom_id, error: r.result.type }) + '\n'); continue }
      const m = r.result.message as Anthropic.Message
      const u = cost(MODEL, m.usage, true); usd += u; inTok += m.usage.input_tokens; outTok += m.usage.output_tokens
      const q = byId.get(r.custom_id)
      // Taken offline since it was sent, or an Air Regulations result sent without the rules text.
      if (!q || (!entry.rules && q.subject === AR)) { fs.appendFileSync(OUT, JSON.stringify({ id: r.custom_id, superseded: true, usd: u }) + '\n'); continue }
      const key = q.options.find(o => o.c)!.l
      if (m.stop_reason === 'refusal') { fs.appendFileSync(OUT, JSON.stringify({ id: r.custom_id, subject: q.subject, key, answer: 'refused', agree: false, usd: u }) + '\n'); continue }
      let j: Record<string, string>
      try { j = JSON.parse(textOf(m)) } catch { fs.appendFileSync(OUT, JSON.stringify({ id: r.custom_id, error: 'unreadable', usd: u }) + '\n'); continue }
      fs.appendFileSync(OUT, JSON.stringify(mode === 'blind'
        ? { id: r.custom_id, subject: q.subject, key, answer: j.answer, confidence: j.confidence, reason: j.reason, agree: j.answer === key, ...(j.answer === 'G' ? { needsLaw: true } : {}), usd: u }
        : { id: r.custom_id, subject: q.subject, key, ...j, usd: u }) + '\n')
    }
    await logCall(`batch:${RUN}`, MODEL, { input_tokens: inTok, output_tokens: outTok }, true)
    entry.usd = usd; state.spent = state.submitted.reduce((a, s) => a + (s.usd ?? 0), 0); save()
    console.error(`collected ${entry.batch}: ${entry.ids.length} questions, $${usd.toFixed(2)}; total $${state.spent.toFixed(2)}`)
  }

  for (const s of state.submitted) if (s.usd == null) await collect(s)

  // Pessimistic per-question estimate for the cap check: the dearest question seen so far in
  // this run, x1.5 (or --est before the first chunk ends), times the chunk size.
  let perQ = Number(arg('--est', '0.02'))
  for (let i = 0; i < todo.length; i += CHUNK) {
    const chunk = todo.slice(i, i + CHUNK)
    const seen = state.submitted.filter(s => s.usd != null)
    if (seen.length) perQ = Math.max(...seen.map(s => s.usd! / s.ids.length)) * 1.5
    if (state.spent + chunk.length * perQ > CAP) {
      // Shrink the last chunk to what fits, or stop.
      const fit = Math.floor((CAP - state.spent) / perQ)
      if (fit < 50) { state.stoppedByCap = true; save(); console.error(`stopped by the $${CAP} cap at $${state.spent.toFixed(2)}`); break }
      chunk.splice(fit)
    }
    const batch = await claude.messages.batches.create({ requests: chunk.map(it => ({ custom_id: it.q.id, params: request(it.q, it.prior) })) })
    const entry = { batch: batch.id, ids: chunk.map(it => it.q.id), usd: null as number | null, rules: true }
    state.submitted.push(entry); save()
    console.error(`submitted ${batch.id} with ${chunk.length}`)
    await collect(entry)
    if (chunk.length < Math.min(CHUNK, todo.length - i)) { state.stoppedByCap = true; save(); console.error('stopped by the cap after a shortened chunk'); break }
  }
  const rows = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)).filter(r => !r.superseded) : []
  console.log(JSON.stringify({ run: RUN, results: rows.length, spent: +state.spent.toFixed(2), stoppedByCap: !!state.stoppedByCap }))
})()
