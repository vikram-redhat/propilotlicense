// Shared helpers for the question-bank QA scripts (scripts/qa/*). Run with tsx from the repo
// root; reads .env.local for Supabase and the Anthropic key. Nothing here writes to the DB.
import { config } from 'dotenv'
config({ path: '.env.local' })
import Anthropic from '@anthropic-ai/sdk'
import { createClient } from '@supabase/supabase-js'
import fs from 'fs'

export const db = () => createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
export const claude = new Anthropic({ maxRetries: 5 })

export type Opt = { l: string; t: string; c: boolean }
export type Q = { id: string; subject: string; question_text: string; explanation: string | null; options: Opt[]; last_reviewed_at: string | null }

// Every active question with its options (paged; option queries chunked under the 1,000-row cap).
export async function activeBank(): Promise<Q[]> {
  const sb = db()
  const { data: subs } = await sb.from('subjects').select('id, name')
  const sn = Object.fromEntries((subs ?? []).map(s => [s.id, s.name]))
  const qs: { id: string; subject_id: string; question_text: string; explanation: string | null; last_reviewed_at: string | null }[] = []
  for (let from = 0; ; from += 1000) {
    const { data, error } = await sb.from('questions').select('id, subject_id, question_text, explanation, last_reviewed_at').eq('active', true).order('id').range(from, from + 999)
    if (error) throw new Error(error.message)
    qs.push(...data!); if (data!.length < 1000) break
  }
  const by = new Map<string, Opt[]>()
  for (let i = 0; i < qs.length; i += 200) {
    const { data, error } = await sb.from('question_options').select('question_id, option_letter, option_text, is_correct').in('question_id', qs.slice(i, i + 200).map(q => q.id))
    if (error) throw new Error(error.message)
    for (const o of data!) (by.get(o.question_id) ?? by.set(o.question_id, []).get(o.question_id)!).push({ l: o.option_letter, t: o.option_text, c: o.is_correct })
  }
  return qs.map(q => ({ id: q.id, subject: sn[q.subject_id], question_text: q.question_text, explanation: q.explanation, last_reviewed_at: q.last_reviewed_at, options: (by.get(q.id) ?? []).sort((a, b) => a.l.localeCompare(b.l)) }))
}

// Specific questions, active or not (e.g. ones taken offline for review).
export async function questionsByIds(ids: string[]): Promise<Q[]> {
  const sb = db()
  const { data: subs } = await sb.from('subjects').select('id, name')
  const sn = Object.fromEntries((subs ?? []).map(s => [s.id, s.name]))
  const out: Q[] = []
  for (let i = 0; i < ids.length; i += 150) {
    const part = ids.slice(i, i + 150)
    const [{ data: qs, error }, { data: os, error: oe }] = await Promise.all([
      sb.from('questions').select('id, subject_id, question_text, explanation, last_reviewed_at').in('id', part),
      sb.from('question_options').select('question_id, option_letter, option_text, is_correct').in('question_id', part),
    ])
    if (error || oe) throw new Error((error ?? oe)!.message)
    for (const q of qs!) out.push({ id: q.id, subject: sn[q.subject_id], question_text: q.question_text, explanation: q.explanation, last_reviewed_at: q.last_reviewed_at, options: os!.filter(o => o.question_id === q.id).map(o => ({ l: o.option_letter, t: o.option_text, c: o.is_correct })).sort((a, b) => a.l.localeCompare(b.l)) })
  }
  return out
}

export const numericOptions = (q: Q) => q.options.length === 4 && q.options.filter(o => /\d/.test(o.t)).length >= 3

// Run fn over items with a fixed number in flight, appending each result as a JSON line so a
// rerun skips what's done.
export async function pool<T extends { id: string }, R>(items: T[], n: number, outFile: string, fn: (t: T) => Promise<R>) {
  const done = new Set<string>()
  if (fs.existsSync(outFile)) for (const l of fs.readFileSync(outFile, 'utf8').split('\n')) if (l) done.add(JSON.parse(l).id)
  const todo = items.filter(t => !done.has(t.id))
  let i = 0, finished = 0
  await Promise.all(Array.from({ length: n }, async () => {
    while (i < todo.length) {
      const t = todo[i++]
      try { fs.appendFileSync(outFile, JSON.stringify({ id: t.id, ...(await fn(t)) as object }) + '\n') }
      catch (e) { fs.appendFileSync(outFile + '.errors', JSON.stringify({ id: t.id, error: String(e) }) + '\n') }
      if (++finished % 25 === 0) console.error(`${finished}/${todo.length}`)
    }
  }))
}

// Arithmetic and option parsing live in lib/qa/expr.ts (shared with the live QA gate).
export { evalExpr, firstNumber } from '../../lib/qa/expr'

export function textOf(r: Anthropic.Message): string {
  return r.content.filter((b): b is Anthropic.TextBlock => b.type === 'text').map(b => b.text).join('')
}

// $ per million tokens (input, output) for the models used here.
// Models and prices live in lib/ai/models.ts (one place for the site and the scripts).
export { MODELS } from '../../lib/ai/models'
import { PRICES, usdFor, type Usage } from '../../lib/ai/models'
import { logUsage } from '../../lib/ai/claude'
export const PRICE = PRICES
export const cost = (model: string, u: Usage, batch = false) => usdFor(model, u, batch)
// Every API call is logged to api_usage (feature names start "script:").
export const logCall = (feature: string, model: string, u: Usage, batch = false) => logUsage(`script:${feature}`, model, u, batch)
