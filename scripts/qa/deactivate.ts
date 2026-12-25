// Back up, then deactivate a list of questions (JSON array of ids). Refuses ids on a public
// sample-question page or chapter page unless --allow-public.
//   npx tsx scripts/qa/deactivate.ts ids.json backup-name
import fs from 'fs'
import { db } from './lib'
;(async () => {
  const [file, name] = process.argv.slice(2)
  const ids = JSON.parse(fs.readFileSync(file, 'utf8')) as string[]
  const sb = db()
  const { data: ss } = await sb.from('sample_set').select('question_id').in('question_id', ids)
  const chapterText = fs.readdirSync('content/chapters', { recursive: true }).filter(f => String(f).endsWith('.ts')).map(f => fs.readFileSync(`content/chapters/${f}`, 'utf8')).join('\n')
  const pub = [...new Set([...(ss ?? []).map(r => r.question_id), ...ids.filter(i => chapterText.includes(i))])]
  if (pub.length && !process.argv.includes('--allow-public')) throw new Error(`on public pages: ${pub.join(', ')}`)
  const [{ data: qs }, { data: os }] = await Promise.all([sb.from('questions').select('*').in('id', ids), sb.from('question_options').select('*').in('question_id', ids)])
  const out = `scripts/data/backup_${name}.json`
  fs.writeFileSync(out, JSON.stringify({ questions: qs, options: os }, null, 1))
  const { data, error } = await sb.from('questions').update({ active: false }).in('id', ids).select('id')
  if (error) throw new Error(error.message)
  console.log(`backed up ${qs!.length} to ${out}; deactivated ${data!.length}`)
})()
