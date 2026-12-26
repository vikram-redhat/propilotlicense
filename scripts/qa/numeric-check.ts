// Recompute numerical questions in code. The qaCalc model (lib/ai/models.ts) sees the question and options (not the
// key or explanation), says whether the answer is a calculation, and writes it as arithmetic
// expressions, one per accepted convention. This script evaluates them with a whitelisted
// evaluator (lib.ts evalExpr) and compares with the options and the key.
//
//   npx tsx scripts/qa/numeric-check.ts "Air Navigation" [--limit N]
// Output: scripts/qa/out/numeric-<subject>.jsonl (resumable), then a summary on stdout.
import fs from 'fs'
import { activeBank, claude, cost, evalExpr, firstNumber, logCall, MODELS, numericOptions, pool, textOf, type Q } from './lib'

const MODEL = MODELS.qaCalc
const subject = process.argv[2]
const limit = process.argv.includes('--limit') ? Number(process.argv[process.argv.indexOf('--limit') + 1]) : Infinity
const slug = subject.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40)
fs.mkdirSync('scripts/qa/out', { recursive: true })
const OUT = `scripts/qa/out/numeric-${slug}.jsonl`

const SYSTEM = `You check DGCA (India) CPL/ATPL exam questions. You are given a multiple-choice question and its options, without the answer key.

Decide whether the correct answer is obtained by a numerical calculation from values in the question (or from standard aviation constants). Recalling a fact, a regulation figure, a definition or a table value is NOT a calculation.

If it is a calculation, write the calculation as a single arithmetic expression for each accepted convention. Use only numbers, + - * / ** % ( ), PI, and these functions: sqrt sin cos tan asin acos atan atan2 log log10 exp abs min max round pow rad deg (rad converts degrees to radians, deg converts back; trig functions take radians). No variables, no units, no other names.

Accepted conventions (give one expression per variant that changes the result, up to 4):
- pressure: 27 ft per hPa or 30 ft per hPa
- ISA lapse rate: 1.98°C or 2°C per 1,000 ft; ISA sea level 15°C
- density altitude: 118.8 or 120 ft per °C of ISA deviation
- cloud base: (temperature − dew point) × 400 ft (also accept 1000/2.5 = 400)
- 1 NM = 1852 m, 1 ft = 0.3048 m, 1 kt = 1 NM/h, 1 statute mile = 1609 m; 1 in 60 rule where the question implies it
- Otherwise use the standard textbook method for DGCA exams.

The expression must evaluate to the quantity the options are expressed in, in the options' unit. If the options state more than one number (e.g. a deviation and a temperature), compute the first number that appears in each option.`

const SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['is_calculation', 'variants', 'quantity', 'note'],
  properties: {
    is_calculation: { type: 'boolean' },
    quantity: { type: 'string', description: 'what is computed, with unit' },
    variants: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['label', 'expression'], properties: { label: { type: 'string' }, expression: { type: 'string' } } } },
    note: { type: 'string', description: 'one line on method or why it is not a calculation' },
  },
}

type Res = { verdict: string; key: string; computed: number[]; closest: string[]; keyedValue: number | null; quantity: string; note: string; variants: { label: string; expression: string }[]; usd: number; errors?: string[] }

export function judge(q: Q, values: number[]): Pick<Res, 'verdict' | 'closest' | 'keyedValue'> {
  const key = q.options.find(o => o.c)!
  const nums = q.options.map(o => firstNumber(o.t))
  const keyedValue = firstNumber(key.t)
  const temp = /°|deg|temperature|ISA/i.test(q.question_text + key.t)
  let pass = false
  const closest: string[] = []
  // Options with no number (e.g. "negligible") can't be scored; if the key is one, the check
  // can't judge it.
  if (keyedValue == null) return { verdict: 'unscorable', closest, keyedValue }
  for (const v of values) {
    const bd = Math.min(...nums.filter((n): n is number => n != null).map(n => Math.abs(n - v)))
    // Every option at the minimum distance counts as closest: options that share a number and
    // differ only in words are told apart by the blind answer, not here.
    const tied = q.options.filter((_, i) => nums[i] != null && Math.abs(Math.abs(nums[i]! - v) - bd) < 1e-9).map(o => o.l)
    closest.push(tied.join('/'))
    const tol = temp && Math.abs(v) < 200 ? 1 : Math.max(Math.abs(v) * 0.03, 0.5)
    if (tied.includes(key.l) && bd <= tol + 1e-9) pass = true
  }
  if (pass) return { verdict: 'ok', closest, keyedValue }
  const keyClosestSomewhere = closest.some(c => c.split('/').includes(key.l))
  return { verdict: keyClosestSomewhere ? 'key_closest_but_too_far' : 'key_not_closest', closest, keyedValue }
}

;(async () => {
  if (process.argv.includes('--rejudge')) {
    const byId = new Map((await activeBank()).map(q => [q.id, q]))
    const rows = fs.readFileSync(OUT, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)) as (Res & { id: string })[]
    const fresh = rows.filter(r => byId.has(r.id)).map(r => r.computed?.length ? { ...r, ...judge(byId.get(r.id)!, r.computed) } : r)
    fs.writeFileSync(OUT, fresh.map(r => JSON.stringify(r)).join('\n') + '\n')
  } else {
  const bank = (await activeBank()).filter(q => q.subject === subject && numericOptions(q) && q.options.filter(o => o.c).length === 1).slice(0, limit)
  console.error(`${subject}: ${bank.length} questions with numeric options`)
  await pool(bank, 8, OUT, async (q): Promise<Res> => {
    const r = await claude.messages.create({
      model: MODEL, max_tokens: 16000,
      output_config: { effort: 'high', format: { type: 'json_schema', schema: SCHEMA } },
      system: SYSTEM,
      messages: [{ role: 'user', content: `Question: ${q.question_text}\n\n${q.options.map(o => `${o.l}. ${o.t}`).join('\n')}` }],
    })
    const usd = cost(MODEL, r.usage)
    await logCall('numeric-check', r.model, r.usage)
    const key = q.options.find(o => o.c)!.l
    if (r.stop_reason === 'refusal') return { verdict: 'refused', key, computed: [], closest: [], keyedValue: null, quantity: '', note: '', variants: [], usd }
    const out = JSON.parse(textOf(r)) as { is_calculation: boolean; variants: { label: string; expression: string }[]; quantity: string; note: string }
    if (!out.is_calculation) return { verdict: 'not_calculation', key, computed: [], closest: [], keyedValue: null, quantity: out.quantity, note: out.note, variants: [], usd }
    const errors: string[] = [], computed: number[] = []
    for (const v of out.variants) { try { const x = evalExpr(v.expression); if (Number.isFinite(x)) computed.push(x); else errors.push(`${v.expression}: not finite`) } catch (e) { errors.push(String(e)) } }
    if (!computed.length) return { verdict: 'expression_error', key, computed, closest: [], keyedValue: null, quantity: out.quantity, note: out.note, variants: out.variants, usd, errors }
    return { ...judge(q, computed), key, computed, quantity: out.quantity, note: out.note, variants: out.variants, usd, ...(errors.length ? { errors } : {}) }
  })
  }
  const rows = fs.readFileSync(OUT, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)) as (Res & { id: string })[]
  const tally: Record<string, number> = {}
  for (const r of rows) tally[r.verdict] = (tally[r.verdict] ?? 0) + 1
  const calc = rows.filter(r => !['not_calculation', 'refused', 'unscorable'].includes(r.verdict)).length
  const wrong = rows.filter(r => r.verdict.startsWith('key_')).length
  console.log(JSON.stringify({ subject, checked: rows.length, calculations: calc, wrong, errorRate: calc ? +(wrong / calc * 100).toFixed(1) : 0, tally, usd: +rows.reduce((a, r) => a + r.usd, 0).toFixed(2) }, null, 1))
})()
