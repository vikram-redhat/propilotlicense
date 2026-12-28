import { createServiceClient } from '@/lib/supabase'
import { isAdminRequest } from '@/lib/admin-auth'
import { runQa } from '@/lib/qa/check'
import { isRetired } from '@/lib/qa/retired'

// Runs the QA gate (lib/qa/check.ts) on a saved question and records the result in question_qa.
// With { activate: true }, a question that passes is made live; one that fails stays inactive
// with the reasons returned for the admin. The database trigger (scripts/migrate_question_qa_
// 20261226.sql) enforces the same rule for generated questions, whatever path tries to
// activate them.
export const maxDuration = 300

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!await isAdminRequest(request)) return Response.json({ error: 'Unauthorized' }, { status: 401 })
  const { id } = await params
  const { activate = false } = await request.json().catch(() => ({})) as { activate?: boolean }
  const db = createServiceClient()

  const [{ data: q, error }, { data: opts }] = await Promise.all([
    db.from('questions').select('id, question_text, active').eq('id', id).single(),
    db.from('question_options').select('option_letter, option_text, is_correct').eq('question_id', id).order('option_letter'),
  ])
  if (error || !q) return Response.json({ error: 'Question not found' }, { status: 404 })
  // A question retired on purpose (lib/qa/retired.ts) is not re-checked or reactivated.
  const { data: prior } = await db.from('question_qa').select('reasons').eq('question_id', id).maybeSingle()
  if (isRetired(prior?.reasons)) return Response.json({ error: `Retired: ${(prior!.reasons as string[]).join('; ')}. Rewrite it and clear its QA record first.` }, { status: 409 })
  const options = (opts ?? []).map(o => ({ l: o.option_letter, t: o.option_text, c: o.is_correct }))

  let result
  try { result = await runQa({ question_text: q.question_text, options }) }
  catch (e) { return Response.json({ error: `QA check failed to run: ${e instanceof Error ? e.message : e}` }, { status: 502 }) }

  // Recorded against the exact content checked. Missing table (migration not run yet): the
  // result still decides activation below.
  const { data: hash } = await db.rpc('qa_content_hash', { qid: id, qtext: q.question_text })
  if (hash) {
    await db.from('question_qa').upsert({
      question_id: id, status: result.pass ? 'pass' : 'fail', content_hash: hash,
      key_letter: options.find(o => o.c)?.l ?? null, blind_answer: result.blind.answer, blind_model: result.blind.model,
      calc: result.calc, reasons: result.reasons, checked_at: new Date().toISOString(),
    })
  }

  let activated = false
  if (activate && result.pass && !q.active) {
    const { error: ae } = await db.from('questions').update({ active: true }).eq('id', id)
    if (ae) return Response.json({ ...result, activated: false, error: ae.message }, { status: 409 })
    activated = true
  }
  return Response.json({ ...result, activated })
}
