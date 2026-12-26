// Back up, then deactivate a list of questions (JSON array of ids). Refuses ids on a public
// sample-question page or chapter page unless --allow-public.
//   npx tsx scripts/qa/deactivate.ts ids.json backup-name
import fs from 'fs'
import { db } from './lib'
;(async () => {
  const [file, name] = process.argv.slice(2)
  const ids = JSON.parse(fs.readFileSync(file, 'utf8')) as string[]
  const sb = db()
  const { data: ssAll } = await sb.from('sample_set').select('question_id')
  const ss = (ssAll ?? []).filter(r => ids.includes(r.question_id))
  const chapterText = fs.readdirSync('content/chapters', { recursive: true }).filter(f => String(f).endsWith('.ts')).map(f => fs.readFileSync(`content/chapters/${f}`, 'utf8')).join('\n')
  const pub = [...new Set([...(ss ?? []).map(r => r.question_id), ...ids.filter(i => chapterText.includes(i))])]
  if (pub.length && !process.argv.includes('--allow-public')) throw new Error(`on public pages: ${pub.join(', ')}`)
  // Chunked: long .in() lists overflow the request URL, and reads cap at 1,000 rows.
  const qs: unknown[] = [], os: unknown[] = []
  for (let i = 0; i < ids.length; i += 150) {
    const part = ids.slice(i, i + 150)
    const [{ data: q, error: qe }, { data: o, error: oe }] = await Promise.all([sb.from('questions').select('*').in('id', part), sb.from('question_options').select('*').in('question_id', part)])
    if (qe || oe) throw new Error((qe ?? oe)!.message)
    qs.push(...q!); os.push(...o!)
  }
  if (qs.length !== ids.length) throw new Error(`backup has ${qs.length} of ${ids.length} questions: not deactivating`)
  const out = `scripts/data/backup_${name}.json`
  fs.writeFileSync(out, JSON.stringify({ questions: qs, options: os }, null, 1))
  let n = 0
  for (let i = 0; i < ids.length; i += 150) {
    const { data, error } = await sb.from('questions').update({ active: false }).in('id', ids.slice(i, i + 150)).select('id')
    if (error) throw new Error(error.message)
    n += data!.length
  }
  console.log(`backed up ${qs.length} questions (${os.length} options) to ${out}; deactivated ${n}`)
})()
