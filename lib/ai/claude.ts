import Anthropic from '@anthropic-ai/sdk'
import { MODELS, usdFor, type Feature, type Usage } from '@/lib/ai/models'
import { createServiceClient } from '@/lib/supabase'

// The one way the site calls Claude: picks the model for the feature (lib/ai/models.ts), returns
// the reply's text (skipping thinking blocks, which the 5.6 models always produce), and logs the
// tokens and cost of every call to api_usage (scripts/migrate_api_usage_20261226.sql).
//
// The 5.6 models always think, and thinking counts towards max_tokens: give each call room
// (several thousand tokens even for a one-word answer) and steer depth with effort.

export async function logUsage(feature: string, model: string, usage: Usage, batch = false) {
  try {
    const { error } = await createServiceClient().from('api_usage').insert({
      feature, model, input_tokens: usage.input_tokens, output_tokens: usage.output_tokens,
      cache_read_tokens: usage.cache_read_input_tokens ?? 0, cache_write_tokens: usage.cache_creation_input_tokens ?? 0,
      usd: usdFor(model, usage, batch),
    })
    if (error) console.error('[api_usage]', error.message)
  } catch (e) { console.error('[api_usage]', e) }
}

type Params = Omit<Anthropic.MessageCreateParamsNonStreaming, 'model'>

export async function callClaude(feature: Feature, params: Params, client = new Anthropic({ maxRetries: 2, timeout: 150_000 })): Promise<{ message: Anthropic.Message; text: string }> {
  const model = MODELS[feature]
  const message = await client.messages.create({ ...params, model })
  await logUsage(feature, message.model, message.usage)
  const text = message.content.filter((b): b is Anthropic.TextBlock => b.type === 'text').map(b => b.text).join('')
  return { message, text }
}

// This month's API spend so far (UTC month), for the Monday email.
export async function monthlyApiSpend(): Promise<{ usd: number; calls: number } | null> {
  const start = new Date(); start.setUTCDate(1); start.setUTCHours(0, 0, 0, 0)
  const db = createServiceClient()
  let usd = 0, calls = 0
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db.from('api_usage').select('usd').gte('created_at', start.toISOString()).range(from, from + 999)
    if (error) return null
    for (const r of data ?? []) { usd += Number(r.usd); calls++ }
    if ((data ?? []).length < 1000) break
  }
  return { usd, calls }
}
