// Run the live QA gate (lib/qa/check.ts) on questions by script, exactly as
// /api/admin/questions/[id]/qa does: record question_qa and activate only on a pass.
//   node --import tsx scripts/qa/gate.ts ids.json
import fs from 'fs'
import { db, questionsByIds } from './lib'
import { runQa } from '../../lib/qa/check'
import { isRetired } from '../../lib/qa/retired'
;(async () => {
  const sb = db()
  const ids = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')) as string[]
  const qs = await questionsByIds(ids)
  let live = 0; const held: { id: string; reasons: string[] }[] = []
  for (const q of qs) {
    // Retired on purpose (lib/qa/retired.ts): never re-checked or reactivated here.
    const { data: prior } = await sb.from('question_qa').select('reasons').eq('question_id', q.id).maybeSingle()
    if (isRetired(prior?.reasons)) { held.push({ id: q.id, reasons: ['retired: ' + (prior!.reasons as string[]).join('; ')] }); continue }
    const r = await runQa({ question_text: q.question_text, options: q.options })
    const { data: hash } = await sb.rpc('qa_content_hash', { qid: q.id, qtext: q.question_text })
    await sb.from('question_qa').upsert({ question_id: q.id, status: r.pass ? 'pass' : 'fail', content_hash: hash, key_letter: q.options.find(o => o.c)?.l ?? null, blind_answer: r.blind.answer, blind_model: r.blind.model, calc: r.calc, reasons: r.reasons, checked_at: new Date().toISOString() })
    if (r.pass) { const { error } = await sb.from('questions').update({ active: true }).eq('id', q.id); if (error) held.push({ id: q.id, reasons: [error.message] }); else live++ }
    else held.push({ id: q.id, reasons: r.reasons })
  }
  fs.writeFileSync(process.argv[2].replace(/\.json$/, '.gate.json'), JSON.stringify({ live, held }, null, 1))
  console.log(JSON.stringify({ checked: qs.length, live, held: held.length }))
  for (const h of held) console.log(h.id.slice(0, 8), h.reasons.join('; ').slice(0, 200))
})()
