import { createServiceClient } from '@/lib/supabase'
import { todayInIndia } from '@/lib/dgca-exams'
import type { Notice } from '@/lib/dgca-notices'

// The Pariksha notice board page (/dgca-pariksha-notice-board): DGCA's Pilot-board notices as
// our twice-daily check saw them (dgca_notice_snapshots, written by app/api/cron/dgca-notices),
// with the date each was first seen. Revalidated after every successful check.

export const NOTICE_BOARD_PATH = '/dgca-pariksha-notice-board'

export type NoticeType = 'Result' | 'Admit card' | 'Venue' | 'Schedule' | 'Other'
export type BoardNotice = { title: string; url: string; firstSeen: string; type: NoticeType }

export function noticeType(title: string): NoticeType {
  if (/result/i.test(title)) return 'Result'
  if (/admit card/i.test(title)) return 'Admit card'
  if (/venue/i.test(title)) return 'Venue'
  if (/schedule|calendar|date|extension|postpone|reschedul|public notice|online examination session|examination session/i.test(title)) return 'Schedule'
  return 'Other'
}

export async function pilotNotices(limit = 20): Promise<BoardNotice[]> {
  const { data, error } = await createServiceClient().from('dgca_notice_snapshots')
    .select('ran_at, notices').eq('ok', true).neq('trigger', 'test').order('ran_at', { ascending: true }).limit(2000)
  if (error) throw new Error(`dgca_notice_snapshots: ${error.message}`)
  // First sighting of each notice (by link, else title), in DGCA's own order within a check.
  const seen = new Map<string, BoardNotice & { order: number }>()
  let order = 0
  for (const row of (data ?? []) as { ran_at: string; notices: Notice[] | null }[]) {
    const day = todayInIndia(new Date(row.ran_at))
    for (const n of row.notices ?? []) {
      if (n.board !== 'pilot' || !n.url) continue
      const key = n.url
      if (!seen.has(key)) seen.set(key, { title: n.title, url: n.url, firstSeen: day, type: noticeType(n.title), order: order++ })
    }
  }
  // Newest first; within a day, as DGCA lists them (its list is newest first).
  return [...seen.values()]
    .sort((a, b) => b.firstSeen.localeCompare(a.firstSeen) || a.order - b.order)
    .slice(0, limit)
    .map(({ order: _o, ...n }) => n)
}
