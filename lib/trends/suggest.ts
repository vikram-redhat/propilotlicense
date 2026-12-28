import Anthropic from '@anthropic-ai/sdk'
import { callClaude } from '@/lib/ai/claude'
import type { Topic } from './gsc'
import type { Item, Page } from './sources'

// Relevance filter and suggested actions for the weekly digest. With ANTHROPIC_API_KEY, a small
// model (lib/ai/models.ts, digest) does both; without it, keyword rules. It only suggests: nothing is written or
// published from here.

export type Suggestion = {
  basedOn: string[]          // candidate ids: t<n> topics, i<n> items
  signal: string
  action: 'new_page' | 'update_page' | 'add_faq'
  workingTitle: string       // for new_page
  pagePath: string           // for update_page / add_faq
  section: string
  why: string
}
// Search topics the matched page already answers: listed in the email as "already covered".
export type Covered = { basedOn: string[]; pagePath: string; coveredBy: string }
export type SuggestResult = { method: 'claude' | 'keywords'; relevantItemIds: string[]; suggestions: Suggestion[]; covered: Covered[]; error?: string; modelOff?: boolean }

const KEEP = /pilot|licen[cs]e|\bcpl\b|\batpl\b|\bppl\b|dgca (exam|pariksha)|pariksha|exam|flying (school|training)|\bfto\b|medical|class (1|2|i|ii)\b|air regulation|\bcar\b|civil aviation requirement|rules of the air|vayuyan|adhiniyam|niyam|aircraft rules|eligibility|computer number|egca/i
const DROP = /\b(crash|accident|killed|dead|death|fares?|airfares?|tickets?|share price|stock|ipo|quarterly|profit|loss|revenue|merger|salar(y|ies)|pay|unpaid|wages|layoffs?)\b|hidden charges|cabin crew|air hostess|\bame\b|aircraft maintenance engineer/i
const RULE_CHANGE = /rule|amend|draft|notif|vayuyan|adhiniyam|niyam|\bcar\b|regulation/i

function keywordSuggest(topics: { id: string; t: Topic }[], items: { id: string; i: Item }[], pages: Page[]): SuggestResult {
  const relevant = items.filter(({ i }) => KEEP.test(i.title) && (!DROP.test(i.title) || RULE_CHANGE.test(i.title)))
  const pageTitle = (p: string | null) => pages.find(pg => pg.url === p || pg.path === p)?.title ?? p ?? ''
  const suggestions: Suggestion[] = []
  for (const { id, t } of topics) {
    const path = t.page ? new URL(t.page).pathname : ''
    if (t.kinds.includes('gap')) suggestions.push({ basedOn: [id], signal: signalOf(t), action: 'new_page', workingTitle: titleCase(t.label), pagePath: '', section: '', why: 'Students are searching for this and no page has it in its title or H1.' })
    else if (t.kinds.includes('weak') && path) suggestions.push({ basedOn: [id], signal: signalOf(t), action: 'update_page', workingTitle: '', pagePath: path, section: 'title, H1 and the section answering this query', why: `We show up but below the first page with ${pageTitle(t.page)}.` })
    else if (t.kinds.includes('back') && path) suggestions.push({ basedOn: [id], signal: signalOf(t), action: 'update_page', workingTitle: '', pagePath: path, section: 'the section answering this query', why: 'Changed a lot since it was last shown; check the page still answers it well.' })
    else if (path) suggestions.push({ basedOn: [id], signal: signalOf(t), action: 'add_faq', workingTitle: '', pagePath: path, section: 'FAQ', why: 'Searches are rising; answer the query directly on the ranking page.' })
  }
  for (const { id, i } of relevant.filter(({ i }) => RULE_CHANGE.test(i.title)).slice(0, 2)) {
    suggestions.push({ basedOn: [id], signal: `${i.publisher ?? i.source}: ${i.title}`, action: 'update_page', workingTitle: '', pagePath: '/guides', section: 'check whether this changes anything we say', why: 'An official or news item mentions a rule change.' })
  }
  return { method: 'keywords', relevantItemIds: relevant.map(r => r.id), suggestions: suggestions.slice(0, 5), covered: [] }
}

export function signalOf(t: Topic): string {
  const change = t.prior === 0 ? 'new this week' : `up ${(t.week / (t.prior / 4)).toFixed(1)}x on the weekly average`
  const rank = t.bestPosition === null ? '' : `, we rank ${t.bestPosition.toFixed(1)}${t.page ? ` with ${new URL(t.page).pathname}` : ''}`
  const was = t.was ? ` (back: last shown ${t.was.shownAt.slice(0, 10)} with ${t.was.week} impressions${t.was.position !== null ? `, best position ${t.was.position.toFixed(1)}` : ''})` : ''
  return `${t.label}: ${t.week} impressions, ${change}${rank}${was}`
}
const titleCase = (s: string) => s.replace(/\b(dgca|cpl|atpl|ppl|fto)\b/gi, m => m.toUpperCase()).replace(/^\w/, c => c.toUpperCase())

const SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['relevant_item_ids', 'suggestions', 'already_covered'],
  properties: {
    relevant_item_ids: { type: 'array', items: { type: 'string' } },
    already_covered: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['based_on', 'page_path', 'covered_by'],
        properties: {
          based_on: { type: 'array', items: { type: 'string' } },
          page_path: { type: 'string' },
          covered_by: { type: 'string' },
        },
      },
    },
    suggestions: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['based_on', 'signal', 'action', 'working_title', 'page_path', 'section', 'why'],
        properties: {
          based_on: { type: 'array', items: { type: 'string' } },
          signal: { type: 'string' },
          action: { type: 'string', enum: ['new_page', 'update_page', 'add_faq'] },
          working_title: { type: 'string' },
          page_path: { type: 'string' },
          section: { type: 'string' },
          why: { type: 'string' },
        },
      },
    },
  },
} as const

const SYSTEM = `You help the editor of ProPilotLicence (propilotlicence.com), an exam-prep site for Indian DGCA pilot licence exams (CPL/ATPL), decide what to write each week. You only suggest; the editor chooses, and content is later written from source documents.

Two jobs:
1. Relevance. Of the news/official items, return the ids of those about: pilot licensing, DGCA exams and eligibility, CPL/ATPL, flying schools (FTOs), pilot medicals, Air Regulations content (CARs, rules of the air), the Bharatiya Vayuyan Adhiniyam or Niyam. Drop news about air fares, ticket charges and passenger rights, airline business news, and pilot employment terms (pay, contracts, hiring, layoffs), unless the item changes pilot licences, exams, training or medicals. Also drop accidents (unless a rule changes as a result), items only about aircraft maintenance engineers (AME) or only about cabin crew, and anything else.
2. Suggestions. At most 5, ranked by value to students (search demand first, then official rule changes that affect what students must know). Each has exactly one action:
   - new_page: give a working_title; page_path "".
   - update_page: page_path must be one of OUR PAGES; name the section to change.
   - add_faq: page_path must be one of OUR PAGES; section "FAQ"; give the question in why.
   Search positions: 1–5 is strong, 6–10 is page one, over 10 is weak (off page one). Describe positions only in these terms; don't call 1–10 "low" or "poor".
   "signal" states the evidence using only numbers and facts given in the input (for topics, reuse the given signal text). "why" is one short sentence. based_on lists the candidate ids used. Don't invent facts, dates or numbers; if you mention a "seen in news" date, say "seen in news", never "published". Don't suggest anything based only on dropped items.
   What a page already covers: for the pages matched to this week's searches, MATCHED PAGE CONTENTS lists their H2s, H3s and FAQ questions. Don't suggest a section, FAQ or new page for something a page already covers (for example a heading or FAQ question that answers the query, even in different words). List it in already_covered instead: based_on the topic ids, page_path the page, covered_by the heading or FAQ question that covers it. Suggest a change to a covered topic only if the evidence shows a specific gap (say which).
   Topics of kind "back" were in an earlier digest and have changed a lot since (their signal gives the figures then and now); they may still be already covered.
   Only suggest what clearly helps students. Don't fill up to 5: fewer is fine, and none is fine.`

export async function suggest(topics: { id: string; t: Topic }[], items: { id: string; i: Item }[], pages: Page[], opts: { noModel?: boolean } = {}): Promise<SuggestResult> {
  if (opts.noModel) return { ...keywordSuggest(topics, items, pages), modelOff: true }
  if (!process.env.ANTHROPIC_API_KEY) return keywordSuggest(topics, items, pages)
  if (!topics.length && !items.length) return { method: 'claude', relevantItemIds: [], suggestions: [], covered: [] }
  // The pages this week's search topics landed on, with what they already cover.
  const pathOf = (u: string) => { try { return new URL(u).pathname } catch { return u } }
  const matched = new Set(topics.flatMap(({ t }) => t.page ? [pathOf(t.page)] : []))
  const input = [
    'OUR PAGES (path | title | H1):',
    ...pages.map(p => `${p.path} | ${p.title} | ${p.h1}`),
    '',
    'MATCHED PAGE CONTENTS (pages matched to this week\'s search topics):',
    ...pages.filter(p => matched.has(p.path)).map(p => [
      p.path,
      `  H2s: ${p.h2s.join(' | ') || '(none)'}`,
      `  H3s: ${p.h3s.join(' | ') || '(none)'}`,
      `  FAQ questions: ${p.faqs.join(' | ') || '(none)'}`,
    ].join('\n')),
    '',
    'SEARCH CONSOLE TOPICS (id | kinds | signal | queries):',
    ...topics.map(({ id, t }) => `${id} | ${t.kinds.join(',')} | ${signalOf(t)} | ${t.queries.slice(0, 5).join('; ')}`),
    '',
    'NEWS AND OFFICIAL ITEMS (id | source | publisher | date | title). Dates marked "seen in news" are when Google News listed the item, not when the source published it:',
    ...items.map(({ id, i }) => `${id} | ${i.source} | ${i.publisher ?? ''} | ${i.publishedAt ? `${i.source === 'dgca' ? '' : 'seen in news '}${i.publishedAt.slice(0, 10)}` : ''} | ${i.title}${i.summary ? ` | ${i.summary.slice(0, 200)}` : ''}`),
  ].join('\n')
  try {
    // Model from lib/ai/models.ts (digest). It always thinks, and thinking counts towards
    // max_tokens, so the limit leaves room for it.
    const { message: res, text } = await callClaude('digest', {
      max_tokens: 16000,
      system: SYSTEM,
      messages: [{ role: 'user', content: input }],
      output_config: { effort: 'medium', format: { type: 'json_schema', schema: SCHEMA as unknown as Record<string, unknown> } },
    }, new Anthropic({ timeout: 200_000, maxRetries: 1 }))
    if (res.stop_reason !== 'end_turn') throw new Error(`stopped: ${res.stop_reason}`)
    const out = JSON.parse(text) as { relevant_item_ids: string[]; already_covered: { based_on: string[]; page_path: string; covered_by: string }[]; suggestions: { based_on: string[]; signal: string; action: Suggestion['action']; working_title: string; page_path: string; section: string; why: string }[] }
    const ids = new Set([...topics.map(t => t.id), ...items.map(i => i.id)])
    return {
      method: 'claude',
      relevantItemIds: out.relevant_item_ids.filter(id => ids.has(id)),
      suggestions: out.suggestions.slice(0, 5).map(s => ({
        basedOn: s.based_on.filter(id => ids.has(id)), signal: s.signal, action: s.action,
        workingTitle: s.working_title, pagePath: s.page_path, section: s.section, why: s.why,
      })),
      covered: out.already_covered.map(c => ({ basedOn: c.based_on.filter(id => ids.has(id)), pagePath: c.page_path, coveredBy: c.covered_by })).filter(c => c.basedOn.length),
    }
  } catch (e) {
    const r = keywordSuggest(topics, items, pages)
    return { ...r, error: `Claude failed (${e instanceof Error ? e.message : String(e)}); used keyword rules` }
  }
}
