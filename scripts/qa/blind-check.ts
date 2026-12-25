// Blind second answer: Claude Fable 5.2 answers each question without the key or explanation,
// with two extra choices ("none of these is correct", "more than one is correct"). Any answer
// other than the keyed letter is a disagreement to review.
//
//   npx tsx scripts/qa/blind-check.ts pilot [N=300]   -> random sample, half conceptual, half numeric
//   npx tsx scripts/qa/blind-check.ts ids file.json   -> exactly these questions
// Output: scripts/qa/out/blind-<run>.jsonl (resumable) and a summary with cost per question.
import fs from 'fs'
import { activeBank, claude, cost, numericOptions, pool, textOf, type Q } from './lib'

const MODEL = 'claude-fable-5-2'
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
  const bank = (await activeBank()).filter(q => q.options.length === 4 && q.options.filter(o => o.c).length === 1)
  let items: (Q & { kind: string })[]
  let run: string
  if (mode === 'pilot') {
    const n = Number(arg ?? 300), r = rng(20261226)
    const numeric = bank.filter(numericOptions), conceptual = bank.filter(q => !numericOptions(q))
    items = [...stratified(conceptual, n / 2, r).map(q => ({ ...q, kind: 'conceptual' })), ...stratified(numeric, n / 2, r).map(q => ({ ...q, kind: 'numeric' }))]
    run = `pilot-${n}`
  } else {
    const ids = new Set(JSON.parse(fs.readFileSync(arg, 'utf8')) as string[])
    items = bank.filter(q => ids.has(q.id)).map(q => ({ ...q, kind: numericOptions(q) ? 'numeric' : 'conceptual' }))
    run = `ids-${arg.split('/').pop()!.replace(/\.json$/, '')}`
  }
  fs.mkdirSync('scripts/qa/out', { recursive: true })
  const OUT = `scripts/qa/out/blind-${run}.jsonl`
  console.error(`${run}: ${items.length} questions`)
  await pool(items, 6, OUT, async q => {
    // Server-side fallback on a refusal (routes by category); the serving model is recorded.
    const r = await claude.beta.messages.create({
      model: MODEL, max_tokens: 16000, system: SYSTEM,
      betas: ['server-side-fallback-2026-07-01'],
      // @ts-expect-error: newer than the installed SDK's types
      fallbacks: 'default',
      output_config: { effort: 'high', format: { type: 'json_schema', schema: SCHEMA } },
      messages: [{ role: 'user', content: `${q.question_text}\n\n${q.options.map(o => `${o.l}. ${o.t}`).join('\n')}\nE. None of these is correct\nF. More than one option is correct` }],
    }) as unknown as Parameters<typeof textOf>[0]
    const key = q.options.find(o => o.c)!.l
    const usd = cost(MODEL, r.usage)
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
