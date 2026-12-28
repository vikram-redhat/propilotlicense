import type { Topic } from './gsc'

// Which Search Console topics the weekly digest may list (lib/trends/digest.ts).
//
// trend_items keeps one row per topic and kind (gsc:<kind>:<key>). A row the digest emailed is
// 'sent', with the figures shown in that email in data ({ week, position }) and sent_at; a
// later email that shows the topic again overwrites both, so they are always the last-shown
// figures. ("Already covered" topics are marked sent the same way.)
//
// - Ignored (any kind of the topic): the topic stays out for good.
// - Sent: that kind stays out, unless the topic has changed a lot since it was last shown. Then
//   it comes back under the kind 'back', with its other kinds this week, and `was` holds the
//   last-shown figures. A lot: weekly impressions at least double the last-shown figure (and at
//   least 20 this week), or the best position 3 or more places worse (a bigger number).

export type ShownRow = { fingerprint: string; status: string; sent_at: string | null; data: { week?: number; position?: number | null } | null }
export type Shown = { week: number; position: number | null; shownAt: string }
export type TopicState = { ignored: boolean; sentKinds: Set<string>; last: Shown | null }

export const BACK_MIN_WEEK = 20
export const BACK_POSITION_DROP = 3

// notSentAfter (dry-run replay): rows sent at or after this time count as not sent.
export function topicStates(rows: ShownRow[], notSentAfter?: string): Map<string, TopicState> {
  const states = new Map<string, TopicState>()
  for (const r of rows) {
    const m = r.fingerprint.match(/^gsc:([a-z]+):(.*)$/)
    if (!m) continue
    const [, kind, key] = m
    const s = states.get(key) ?? (states.set(key, { ignored: false, sentKinds: new Set(), last: null }), states.get(key)!)
    if (r.status === 'ignored') { s.ignored = true; continue }
    if (r.status !== 'sent') continue
    if (notSentAfter && r.sent_at && Date.parse(r.sent_at) >= Date.parse(notSentAfter)) continue
    s.sentKinds.add(kind)
    const week = r.data?.week
    if (typeof week === 'number' && r.sent_at && (!s.last || Date.parse(r.sent_at) > Date.parse(s.last.shownAt))) {
      s.last = { week, position: typeof r.data?.position === 'number' ? r.data.position : null, shownAt: r.sent_at }
    }
  }
  return states
}

export function changedALot(t: Pick<Topic, 'week' | 'bestPosition'>, last: Shown): boolean {
  const impressions = t.week >= BACK_MIN_WEEK && t.week >= 2 * last.week
  const position = t.bestPosition !== null && last.position !== null && t.bestPosition - last.position >= BACK_POSITION_DROP
  return impressions || position
}

// This week's topics with only what may be listed: ignored topics removed, sent kinds removed
// unless the topic is back.
export function freshTopics(topics: Topic[], states: Map<string, TopicState>): Topic[] {
  const out: Topic[] = []
  for (const t of topics) {
    const s = states.get(t.key)
    if (!s) { if (t.kinds.length) out.push(t); continue }
    if (s.ignored) continue
    if (s.last && changedALot(t, s.last)) { out.push({ ...t, kinds: [...t.kinds.filter(k => k !== 'back'), 'back'], was: s.last }); continue }
    const kinds = t.kinds.filter(k => k !== 'back' && !s.sentKinds.has(k))
    if (kinds.length) out.push({ ...t, kinds })
  }
  return out
}
