// Apply verified fixes (from a scripts/qa/fixes_*.py run) to questions and their options, by
// option letter. Questions stay inactive; the caller takes a backup first.
//   npx tsx scripts/qa/apply-fixes.ts scripts/qa/out/fixes_met_20261226.json
import fs from 'fs'
import { db } from './lib'
type Fix = { id: string; key: string; options: Record<string, string>; explanation: string; question_text: string | null }
;(async () => {
  const sb = db()
  const fixes = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')) as Fix[]
  for (const f of fixes) {
    const { data: q } = await sb.from('questions').select('active').eq('id', f.id).single()
    if (!q || q.active) throw new Error(`${f.id} is active or missing: not touching it`)
    const { error: qe } = await sb.from('questions').update({ explanation: f.explanation, ...(f.question_text ? { question_text: f.question_text } : {}), active: false }).eq('id', f.id)
    if (qe) throw new Error(qe.message)
    for (const [l, t] of Object.entries(f.options)) {
      const { data, error } = await sb.from('question_options').update({ option_text: t, is_correct: l === f.key }).eq('question_id', f.id).eq('option_letter', l).select('id')
      if (error || data?.length !== 1) throw new Error(`${f.id} ${l}: ${error?.message ?? `${data?.length} rows`}`)
    }
  }
  console.log(`applied ${fixes.length} fixes (inactive)`)
})()
