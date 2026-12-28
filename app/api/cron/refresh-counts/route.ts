import { revalidateSamplePages } from '@/lib/sample-sets'

// Refreshes the live question counts and the sample-question pages on demand, after a bulk
// change to the question bank, without running the DGCA notice check (which does the same
// refresh twice a day). Same secret as the crons: "Authorization: Bearer <CRON_SECRET>".
export const dynamic = 'force-dynamic'

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET
  if (!secret) return Response.json({ error: 'CRON_SECRET is not set' }, { status: 500 })
  if (req.headers.get('authorization') !== `Bearer ${secret}`) return Response.json({ error: 'Unauthorized' }, { status: 401 })
  revalidateSamplePages()
  return Response.json({ ok: true, refreshed: new Date().toISOString() })
}
