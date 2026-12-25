import Anthropic from '@anthropic-ai/sdk'
import { evalExpr, judgeCalculation, type Opt } from '@/lib/qa/expr'

// The gate a generated question must pass before it goes live (rule from 26 Dec 2026):
// 1. Blind second answer: Claude Fable 5.2 answers without the key or explanation, and may say
//    "none of these" or "more than one". It must pick the keyed option.
// 2. Calculation check: if the answer is a calculation, Claude Opus 5.5 writes it as arithmetic
//    (one expression per accepted convention) and lib/qa/expr.ts evaluates it. The keyed option
//    must be the closest, within 1° (temperatures) or 3%.
// Anything that can't be verified (refusal, unreadable answer, expression that won't evaluate)
// fails, so the question waits for a person.

export const BLIND_MODEL = 'claude-fable-5-2'
export const CALC_MODEL = 'claude-opus-5-5'

export const BLIND_SYSTEM = `You are an experienced airline captain and DGCA ground instructor answering a DGCA (India) CPL/ATPL exam question. Work it out yourself; no answer key is given.
Choose the single correct option. If no option is correct, answer E. If more than one option is fully correct as written, answer F. For a calculation, do it carefully with standard DGCA exam conventions (27 or 30 ft per hPa, ISA 15°C and 1.98 or 2°C per 1,000 ft, 120 ft per °C for density altitude) and choose the closest option only if it is close enough to be the intended answer.`

const BLIND_SCHEMA = {
  type: 'object', additionalProperties: false, required: ['answer', 'confidence', 'reason'],
  properties: {
    answer: { type: 'string', enum: ['A', 'B', 'C', 'D', 'E', 'F'] },
    confidence: { type: 'string', enum: ['high', 'medium', 'low'] },
    reason: { type: 'string' },
  },
}

export const CALC_SYSTEM = `You check DGCA (India) CPL/ATPL exam questions. You are given a multiple-choice question and its options, without the answer key.

Decide whether the correct answer is obtained by a numerical calculation from values in the question (or from standard aviation constants). Recalling a fact, a regulation figure, a definition or a table value is NOT a calculation.

If it is a calculation, write the calculation as a single arithmetic expression for each accepted convention. Use only numbers, + - * / ** % ( ), PI, and these functions: sqrt sin cos tan asin acos atan atan2 log log10 exp abs min max round pow rad deg (rad converts degrees to radians, deg converts back; trig functions take radians). No variables, no units, no other names.

Accepted conventions (give one expression per variant that changes the result, up to 4):
- pressure: 27 ft per hPa or 30 ft per hPa
- ISA lapse rate: 1.98°C or 2°C per 1,000 ft; ISA sea level 15°C
- density altitude: 118.8 or 120 ft per °C of ISA deviation
- cloud base: (temperature − dew point) × 400 ft
- 1 NM = 1852 m, 1 ft = 0.3048 m, 1 kt = 1 NM/h, 1 statute mile = 1609 m; 1 in 60 rule where the question implies it
- Otherwise use the standard textbook method for DGCA exams.

The expression must evaluate to the quantity the options are expressed in, in the options' unit. If the options state more than one number, compute the first number that appears in each option.`

const CALC_SCHEMA = {
  type: 'object', additionalProperties: false, required: ['is_calculation', 'variants', 'quantity', 'note'],
  properties: {
    is_calculation: { type: 'boolean' },
    quantity: { type: 'string' },
    variants: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['label', 'expression'], properties: { label: { type: 'string' }, expression: { type: 'string' } } } },
    note: { type: 'string' },
  },
}

export type QaQuestion = { question_text: string; options: Opt[] }
export type QaResult = {
  pass: boolean
  reasons: string[]
  blind: { answer: string; confidence?: string; reason?: string; model: string }
  calc: { verdict: string; computed: number[]; closest: string[]; variants: { label: string; expression: string }[]; note: string } | null
}

const text = (m: Anthropic.Message) => m.content.filter((b): b is Anthropic.TextBlock => b.type === 'text').map(b => b.text).join('')
const numeric = (q: QaQuestion) => q.options.filter(o => /\d/.test(o.t)).length >= 3

export async function runQa(q: QaQuestion, client = new Anthropic({ maxRetries: 3 })): Promise<QaResult> {
  const reasons: string[] = []
  const key = q.options.find(o => o.c)
  if (q.options.length !== 4 || q.options.filter(o => o.c).length !== 1 || !key) reasons.push('needs exactly four options and one correct answer')
  if (new Set(q.options.map(o => o.t.trim().toLowerCase())).size !== q.options.length) reasons.push('two options are the same')
  const listing = q.options.map(o => `${o.l}. ${o.t}`).join('\n')

  const [blindRes, calcRes] = await Promise.all([
    client.beta.messages.create({
      model: BLIND_MODEL, max_tokens: 16000, system: BLIND_SYSTEM,
      // Server-side fallback if Fable declines; the serving model is recorded.
      betas: ['server-side-fallback-2026-07-01'],
      // @ts-expect-error: newer than the installed SDK's types
      fallbacks: 'default',
      output_config: { effort: 'high', format: { type: 'json_schema', schema: BLIND_SCHEMA } },
      messages: [{ role: 'user', content: `${q.question_text}\n\n${listing}\nE. None of these is correct\nF. More than one option is correct` }],
    }) as unknown as Promise<Anthropic.Message>,
    numeric(q)
      ? client.messages.create({
          model: CALC_MODEL, max_tokens: 16000, system: CALC_SYSTEM,
          output_config: { effort: 'high', format: { type: 'json_schema', schema: CALC_SCHEMA } },
          messages: [{ role: 'user', content: `Question: ${q.question_text}\n\n${listing}` }],
        })
      : Promise.resolve(null),
  ])

  let blind: QaResult['blind'] = { answer: 'unknown', model: blindRes.model }
  if (blindRes.stop_reason === 'refusal') reasons.push('the blind answer was refused')
  else {
    try { blind = { ...(JSON.parse(text(blindRes)) as { answer: string; confidence: string; reason: string }), model: blindRes.model } }
    catch { reasons.push('the blind answer could not be read') }
    if (blind.answer === 'E') reasons.push(`blind answer: none of the options is correct (${blind.reason ?? ''})`)
    else if (blind.answer === 'F') reasons.push(`blind answer: more than one option is correct (${blind.reason ?? ''})`)
    else if (key && blind.answer !== 'unknown' && blind.answer !== key.l) reasons.push(`blind answer ${blind.answer}, key ${key.l} (${blind.reason ?? ''})`)
  }

  let calc: QaResult['calc'] = null
  if (calcRes) {
    if (calcRes.stop_reason === 'refusal') reasons.push('the calculation check was refused')
    else {
      try {
        const out = JSON.parse(text(calcRes)) as { is_calculation: boolean; variants: { label: string; expression: string }[]; note: string }
        if (out.is_calculation) {
          const computed: number[] = []
          for (const v of out.variants) { try { const x = evalExpr(v.expression); if (Number.isFinite(x)) computed.push(x) } catch { /* counted below */ } }
          if (!computed.length) { reasons.push('the calculation could not be evaluated'); calc = { verdict: 'expression_error', computed, closest: [], variants: out.variants, note: out.note } }
          else {
            const j = judgeCalculation(q.question_text, q.options, computed)
            calc = { verdict: j.verdict, computed, closest: j.closest, variants: out.variants, note: out.note }
            if (j.verdict === 'key_not_closest') reasons.push(`calculation gives ${computed.map(x => +x.toFixed(2)).join(' / ')}, closest option ${j.closest.join(', ')}, not the key`)
            if (j.verdict === 'key_closest_but_too_far') reasons.push(`calculation gives ${computed.map(x => +x.toFixed(2)).join(' / ')}; the keyed option is too far from it`)
          }
        }
      } catch { reasons.push('the calculation check could not be read') }
    }
  }
  return { pass: reasons.length === 0, reasons, blind, calc }
}
