// Which option does each explanation support? The qaCalc model (lib/ai/models.ts) reads the question, the options
// and the explanation (not the key) and names the option the explanation argues for. A
// mismatch with the keyed option means the key or the explanation is wrong. Uses the Message
// Batches API (half price; results usually within an hour).
//
//   npx tsx scripts/qa/explanation-check.ts submit [--ids file.json]   -> prints the batch id
//   npx tsx scripts/qa/explanation-check.ts collect <batch-id>         -> scripts/qa/out/explanation-<id>.jsonl + summary
import fs from 'fs'
import { activeBank, claude, cost, logCall, MODELS, textOf, type Q } from './lib'

const MODEL = MODELS.qaCalc
const SYSTEM = `You are given a multiple-choice exam question, its options, and an explanation written for the correct answer. The answer key is NOT given.
Say which single option the explanation supports as correct, judging only from the explanation's text and reasoning (including any calculation it shows and the final value it reaches). If the explanation supports none of the options, or more than one equally, say so.`
const SCHEMA = {
  type: 'object', additionalProperties: false, required: ['supports', 'reason'],
  properties: {
    supports: { type: 'string', enum: ['A', 'B', 'C', 'D', 'none', 'multiple'] },
    reason: { type: 'string', description: 'one short sentence' },
  },
}
fs.mkdirSync('scripts/qa/out', { recursive: true })

;(async () => {
  const [cmd, arg] = process.argv.slice(2)
  if (cmd === 'submit') {
    let bank = (await activeBank()).filter(q => q.options.length === 4 && q.options.filter(o => o.c).length === 1 && (q.explanation ?? '').trim().length > 40)
    if (arg === '--ids') { const ids = new Set(JSON.parse(fs.readFileSync(process.argv[4], 'utf8')) as string[]); bank = bank.filter(q => ids.has(q.id)) }
    fs.writeFileSync('scripts/qa/out/explanation-keys.json', JSON.stringify(Object.fromEntries(bank.map(q => [q.id, { key: q.options.find(o => o.c)!.l, subject: q.subject }]))))
    const requests = bank.map((q: Q) => ({
      custom_id: q.id,
      params: {
        model: MODEL, max_tokens: 4000, system: SYSTEM,
        output_config: { effort: 'low' as const, format: { type: 'json_schema' as const, schema: SCHEMA } },
        messages: [{ role: 'user' as const, content: `Question: ${q.question_text}\n\n${q.options.map(o => `${o.l}. ${o.t}`).join('\n')}\n\nExplanation: ${q.explanation}` }],
      },
    }))
    const batch = await claude.messages.batches.create({ requests })
    console.log(JSON.stringify({ batch: batch.id, requests: requests.length }))
  } else if (cmd === 'collect') {
    const b = await claude.messages.batches.retrieve(arg)
    if (b.processing_status !== 'ended') { console.log(JSON.stringify({ status: b.processing_status, counts: b.request_counts })); return }
    const keys = JSON.parse(fs.readFileSync('scripts/qa/out/explanation-keys.json', 'utf8')) as Record<string, { key: string; subject: string }>
    const out = `scripts/qa/out/explanation-${arg}.jsonl`
    fs.writeFileSync(out, '')
    let inT = 0, outT = 0, mismatch = 0, n = 0, failed = 0
    for await (const r of await claude.messages.batches.results(arg)) {
      if (r.result.type !== 'succeeded') { failed++; continue }
      const m = r.result.message
      inT += m.usage.input_tokens; outT += m.usage.output_tokens
      if (m.stop_reason === 'refusal') { failed++; continue }
      const j = JSON.parse(textOf(m)) as { supports: string; reason: string }
      const k = keys[r.custom_id]
      const bad = j.supports !== k.key
      n++; if (bad) mismatch++
      fs.appendFileSync(out, JSON.stringify({ id: r.custom_id, subject: k.subject, key: k.key, supports: j.supports, reason: j.reason, mismatch: bad }) + '\n')
    }
    const usd = cost(MODEL, { input_tokens: inT, output_tokens: outT }, true)
    await logCall('explanation-check', MODEL, { input_tokens: inT, output_tokens: outT }, true)
    console.log(JSON.stringify({ checked: n, mismatches: mismatch, failed, usd: +usd.toFixed(2) }))
  }
})()
