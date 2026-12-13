import { loadLiveExamData } from '@/lib/dgca-sessions'

// The live exam sessions and calendars, for the updates bar (components/UpdatesBar.tsx), which
// works out its message in the browser. Rebuilt hourly, and straight away when sessions change
// (revalidateSessionPages in lib/dgca-sessions.ts). Draft rows are never included.
export const dynamic = 'force-static'
export const revalidate = 3600

export async function GET() {
  const { sessions, calendars } = await loadLiveExamData()
  return Response.json({ sessions, calendars })
}
