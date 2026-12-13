import { createServiceClient } from '@/lib/supabase'
import { escapeHtml, formatRangeLong } from '@/lib/dgca-exams'
import { sendOwnerEmail } from '@/lib/email'
import { pingIndexNow } from '@/lib/indexnow'
import { EXAM_DATES_PATH, UPDATES_PATH } from '@/lib/dgca-updates'
import {
  approveCalendar, calendarDecisionEmail, draftSessions, rejectCalendar, verifyCalendarAction, type CalendarAction,
} from '@/lib/dgca-sessions'

// The Approve and Reject links in the "DGCA <year> calendar: N sessions ready to publish" email
// (lib/dgca-sessions.ts). GET shows the drafted sessions with one button; POST (the button)
// approves (drafts go live, the calendar is marked published, pages revalidated, IndexNow
// pinged, confirmation emailed) or rejects (drafts deleted). A confirm step, because email
// scanners open every link. Signed with CRON_SECRET like the results Hide link; 7 days.
export const dynamic = 'force-dynamic'

const page = (title: string, body: string, status = 200) => new Response(
  `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${escapeHtml(title)}</title></head>
<body style="margin:0;padding:40px 16px;background:#f7f8fc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0d1117;">
<div style="max-width:600px;margin:0 auto;background:#fff;border:1px solid #e2e4ea;border-radius:12px;padding:24px;font-size:15px;line-height:1.6;">
<h1 style="font-size:19px;margin:0 0 10px;">${escapeHtml(title)}</h1>${body}</div></body></html>`,
  { status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } },
)

function read(q: URLSearchParams | FormData) {
  const action: CalendarAction = q.get('action') === 'reject' ? 'reject' : 'approve'
  const year = Number(q.get('year')), exp = Number(q.get('exp')), sig = String(q.get('sig') ?? '')
  const check = Number.isInteger(year) && Number.isInteger(exp) ? verifyCalendarAction(action, year, exp, sig) : 'bad'
  return { action, year, exp, sig, check }
}

function refused(check: 'bad' | 'expired') {
  return check === 'bad'
    ? page('Link not valid', '<p>This link isn’t valid. Use the link from the email as it was sent.</p>', 403)
    : page('Link expired', '<p>This link has expired (links last 7 days). Update the sessions by hand.</p>', 410)
}

export async function GET(req: Request) {
  const { action, year, exp, sig, check } = read(new URL(req.url).searchParams)
  if (check !== 'ok') return refused(check)
  const { sessions, calendar } = await draftSessions(createServiceClient(), year)
  if (!sessions.length) return page(`No ${year} drafts waiting`, '<p>They have already been approved or rejected.</p>', 404)
  const list = `<ul style="padding-left:18px;font-size:14px;">${sessions.map(s => `<li>${escapeHtml(s.name)}: ${escapeHtml(formatRangeLong(s.examStart, s.examEnd))}</li>`).join('')}</ul>`
  const form = `<form method="post">${['action', 'year', 'exp', 'sig'].map(k => `<input type="hidden" name="${k}" value="${escapeHtml(String({ action, year, exp, sig }[k as 'action']))}">`).join('')}
<button type="submit" style="background:${action === 'approve' ? '#1a4fc4' : '#a3261a'};color:#fff;border:0;padding:9px 18px;border-radius:6px;font-size:15px;font-weight:600;cursor:pointer;">${action === 'approve' ? `Publish the ${year} calendar` : `Delete the ${year} drafts`}</button></form>`
  return page(action === 'approve' ? `Publish DGCA's ${year} calendar?` : `Reject DGCA's ${year} calendar?`,
    `<p>${sessions.length} sessions${calendar?.url ? `, from <a href="${escapeHtml(calendar.url)}">DGCA's PDF</a>` : ''}. ${action === 'approve' ? 'They go on the exam dates page, /dgca-updates and the updates bar straight away.' : 'The drafts are deleted, and the sessions will need adding by hand.'}</p>${form}${list}`)
}

export async function POST(req: Request) {
  const { action, year, check } = read(await req.formData())
  if (check !== 'ok') return refused(check)
  const db = createServiceClient()
  const { sessions, test } = await draftSessions(db, year)
  if (!sessions.length) return page(`No ${year} drafts waiting`, '<p>They have already been approved or rejected.</p>', 404)
  let count: number
  try { count = action === 'approve' ? await approveCalendar(db, year) : await rejectCalendar(db, year) }
  catch (e) { return page('Couldn’t do it', `<p>${escapeHtml(e instanceof Error ? e.message : String(e))}</p><p>Try again in a minute.</p>`, 500) }
  if (action === 'approve' && !test) await pingIndexNow([EXAM_DATES_PATH, UPDATES_PATH].map(p => `https://www.propilotlicence.com${p}`)).catch(() => {})
  await sendOwnerEmail(calendarDecisionEmail(year, action, count, test)).catch(() => {})
  return action === 'approve'
    ? page(`DGCA ${year} calendar published`, `<p>${count} sessions are live on the <a href="${EXAM_DATES_PATH}">exam dates page</a>, <a href="${UPDATES_PATH}">DGCA Updates</a> and the updates bar.${test ? ' (Test run: IndexNow not pinged.)' : ''}</p>`)
    : page(`DGCA ${year} calendar rejected`, `<p>The ${count} drafted sessions were deleted. Update the sessions by hand.</p>`)
}
