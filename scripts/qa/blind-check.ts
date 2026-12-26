// Blind second answer: Claude Fable 5.2 answers each question without the key or explanation,
// with two extra choices ("none of these is correct", "more than one is correct"). Any answer
// other than the keyed letter is a disagreement to review.
//
//   npx tsx scripts/qa/blind-check.ts pilot [N=300]   -> random sample, half conceptual, half numeric
//   npx tsx scripts/qa/blind-check.ts ids file.json   -> exactly these questions
//   npx tsx scripts/qa/blind-check.ts replay blind-pilot-300.jsonl  -> the same questions as an earlier
//     run, with the wording and keys they had then (scripts/qa/out/bank_snapshot_20261226.json)
// --model <id> picks the answering model (default Claude Fable 5.2). Fable runs with the
// server-side refusal fallback; other models run without one, so every answer is theirs.
// Output: scripts/qa/out/blind-<run>.jsonl (resumable) and a summary with cost per question.
import fs from 'fs'
import { activeBank, claude, cost, numericOptions, pool, PRICE, textOf, type Q } from './lib'

const MODEL = process.argv.includes('--model') ? process.argv[process.argv.indexOf('--model') + 1] : 'claude-fable-5-2'
const SYSTEM = `You are an experienced airline captain and DGCA ground instructor answering a DGCA (India) CPL/ATPL exam question. Work it out yourself; no answer key is given.
Choose the single correct option. If no option is correct, answer E. If more than one option is fully correct as written, answer F. For a calculation, do it carefully with standard DGCA exam conventions (27 or 30 ft per hPa, ISA 15°C and 1.98 or 2°C per 1,000 ft, 120 ft per °C for density altitude) and choose the closest option only if it is close enough to be the intended answer.`
const SCHEMA = {
  type: 'object', additionalProperties: false, required: ['answer', 'confidence', 'reason'],
  properties: {
    answer: { type: 'string', enum: ['A', 'B', 'C', 'D', 'E', 'F'] },
    confidence: { type: 'string', enum: ['high', 'medium', 'low'] },
    reason: { type: 'string', description: 'one or two sentences; for a calculation, the working and result' },
  },
}

// Deterministic shuffle (mulberry32), so the pilot sample can be reproduced.
function rng(seed: number) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
function sample<T>(xs: T[], n: number, r: () => number): T[] { const a = [...xs]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a.slice(0, n) }

// Proportional by subject within each half.
function stratified(pool: Q[], n: number, r: () => number): Q[] {
  const bySub = new Map<string, Q[]>(); for (const q of pool) (bySub.get(q.subject) ?? bySub.set(q.subject, []).get(q.subject)!).push(q)
  const out: Q[] = []
  for (const [, qs] of bySub) out.push(...sample(qs, Math.round(n * qs.length / pool.length), r))
  return sample(out, Math.min(n, out.length), r)
}

;(async () => {
  const [mode, arg] = process.argv.slice(2)
  let items: (Q & { kind: string })[]
  let run: string
  const tag = MODEL === 'claude-fable-5-2' ? '' : `-${MODEL}`
  if (mode === 'replay') {
    const snap = new Map((JSON.parse(fs.readFileSync('scripts/qa/out/bank_snapshot_20261226.json', 'utf8')) as (Q & { options: { l: string; t: string; c: boolean }[] })[]).map(q => [q.id, q]))
    const prior = fs.readFileSync(`scripts/qa/out/${arg}`, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l) as { id: string; kind: string })
    items = prior.map(p => ({ ...snap.get(p.id)!, kind: p.kind }))
    run = `${arg.replace(/^blind-|\.jsonl$/g, '')}${tag}`
  } else {
  const bank = (await activeBank()).filter(q => q.options.length === 4 && q.options.filter(o => o.c).length === 1)
  if (mode === 'pilot') {
    const n = Number(arg ?? 300), r = rng(20261226)
    const numeric = bank.filter(numericOptions), conceptual = bank.filter(q => !numericOptions(q))
    items = [...stratified(conceptual, n / 2, r).map(q => ({ ...q, kind: 'conceptual' })), ...stratified(numeric, n / 2, r).map(q => ({ ...q, kind: 'numeric' }))]
    run = `pilot-${n}${tag}`
  } else {
    const ids = new Set(JSON.parse(fs.readFileSync(arg, 'utf8')) as string[])
    items = bank.filter(q => ids.has(q.id)).map(q => ({ ...q, kind: numericOptions(q) ? 'numeric' : 'conceptual' }))
    run = `ids-${arg.split('/').pop()!.replace(/\.json$/, '')}${tag}`
  }
  }
  fs.mkdirSync('scripts/qa/out', { recursive: true })
  const OUT = `scripts/qa/out/blind-${run}.jsonl`
  console.error(`${run}: ${items.length} questions`)
  await pool(items, 6, OUT, async q => {
    // Server-side fallback on a refusal (routes by category); the serving model is recorded.
    const params = {
      model: MODEL, max_tokens: 16000, system: SYSTEM,
      output_config: { effort: 'high' as const, format: { type: 'json_schema' as const, schema: SCHEMA } },
      messages: [{ role: 'user' as const, content: `${q.question_text}\n\n${q.options.map(o => `${o.l}. ${o.t}`).join('\n')}\nE. None of these is correct\nF. More than one option is correct` }],
    }
    const r = (MODEL === 'claude-fable-5-2'
      // @ts-expect-error: fallbacks is newer than the installed SDK's types
      ? await claude.beta.messages.create({ ...params, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' })
      : await claude.messages.create(params)) as unknown as Parameters<typeof textOf>[0]
    const key = q.options.find(o => o.c)!.l
    const usd = cost(PRICE[r.model] ? r.model : MODEL, r.usage)
    if (r.stop_reason === 'refusal') return { subject: q.subject, kind: q.kind, key, answer: 'refused', agree: false, usd, model: r.model }
    const j = JSON.parse(textOf(r)) as { answer: string; confidence: string; reason: string }
    return { subject: q.subject, kind: q.kind, key, answer: j.answer, confidence: j.confidence, reason: j.reason, agree: j.answer === key, usd, model: r.model, reviewed: !!q.last_reviewed_at }
  })
  const rows = fs.readFileSync(OUT, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l))
  const by: Record<string, { n: number; disagree: number }> = {}
  for (const r of rows) for (const k of [r.subject, `(${r.kind})`, '(all)']) { by[k] ??= { n: 0, disagree: 0 }; by[k].n++; if (!r.agree) by[k].disagree++ }
  const usd = rows.reduce((a, r) => a + r.usd, 0)
  console.log(JSON.stringify({ run, rows: rows.length, usd: +usd.toFixed(2), perQuestion: +(usd / rows.length).toFixed(4), disagreement: Object.fromEntries(Object.entries(by).map(([k, v]) => [k, `${v.disagree}/${v.n} (${(v.disagree / v.n * 100).toFixed(1)}%)`])) }, null, 1))
})()
