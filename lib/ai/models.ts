// Every Claude model the site and the QA scripts use, in one place: change a model here and
// nothing else. Prices are USD per million tokens from
// platform.claude.com/docs/en/about-claude/pricing (checked 26 Dec 2026).

export const MODELS = {
  generator: 'claude-sonnet-5-6',   // /api/admin/generate: writes new questions
  bookChecker: 'claude-sonnet-5-6', // /api/admin/check-book: how well the model knows a book
  qaBlind: 'claude-opus-5-6',       // QA gate: blind second answer (lib/qa/check.ts)
  qaCalc: 'claude-sonnet-5-6',      // QA gate: writes a calculation as arithmetic for code to evaluate
  digest: 'claude-sonnet-5-6',      // weekly trend digest: relevance and suggestions
} as const

export type Feature = keyof typeof MODELS

// [input, output] per million tokens. Cache reads are 0.05x input on the 5.6 models (0.1x on
// older ones), cache writes (5 min) 1.25x; the Message Batches API is half of everything.
export const PRICES: Record<string, { input: number; output: number; cacheRead: number }> = {
  'claude-sonnet-5-6': { input: 2, output: 10, cacheRead: 0.1 },
  'claude-opus-5-6': { input: 4, output: 20, cacheRead: 0.2 },
  'claude-opus-5-5': { input: 4, output: 20, cacheRead: 0.2 },
  'claude-fable-5-2': { input: 8, output: 40, cacheRead: 0.2 },
  'claude-haiku-5-5': { input: 0.1, output: 0.5, cacheRead: 0.01 },
}

export type Usage = { input_tokens: number; output_tokens: number; cache_read_input_tokens?: number | null; cache_creation_input_tokens?: number | null }

export function usdFor(model: string, u: Usage, batch = false): number {
  const p = PRICES[model]
  if (!p) return 0
  const usd = (u.input_tokens * p.input + u.output_tokens * p.output + (u.cache_read_input_tokens ?? 0) * p.cacheRead + (u.cache_creation_input_tokens ?? 0) * p.input * 1.25) / 1e6
  return batch ? usd / 2 : usd
}
