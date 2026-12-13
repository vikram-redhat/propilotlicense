import { createServiceClient } from '@/lib/supabase'
import { escapeHtml } from '@/lib/dgca-exams'
import { verifyIgnore } from '@/lib/trends/ignore'

// The "Ignore" link in the trend digest email (lib/trends/ignore.ts). GET shows what will be
// ignored with a button; POST (the button) sets those trend_items rows to 'ignored', or back to
// 'sent' with action=restore. No login: the link is signed and expires after 60 days.
export const dynamic = 'force-dynamic'

const page = (title: string, body: string, status = 200) => new Response(
  `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${escapeHtml(title)}</title></head>
<body style="margin:0;padding:40px 16px;background:#f7f8fc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0d1117;">
<div style="max-width:560px;margin:0 auto;background:#fff;border:1px solid #e2e4ea;border-radius:12px;padding:24px;font-size:15px;line-height:1.6;">
<h1 style="font-size:19px;margin:0 0 10px;">${escapeHtml(title)}</h1>${body}</div></body></html>`,
  { status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } },
)

function check(fps: string[], exp: number, sig: string): Response | null {
  const v = verifyIgnore(fps, exp, sig)
  if (v === 'bad') return page('Link not valid', '<p>This link isn’t valid. Use the link from the email as it was sent.</p>', 403)
  if (v === 'expired') return page('Link expired', '<p>This link has expired (links last 60 days). Set the item’s status to ignored in the trend_items table in Supabase instead.</p>', 410)
  return null
}

const form = (fps: string[], exp: number, sig: string, action: 'ignore' | 'restore', label: string, primary: boolean) =>
  `<form method="post" style="margin-top:18px;">${fps.map(fp => `<input type="hidden" name="fp" value="${escapeHtml(fp)}">`).join('')}
<input type="hidden" name="exp" value="${exp}"><input type="hidden" name="sig" value="${escapeHtml(sig)}"><input type="hidden" name="action" value="${action}">
<button type="submit" style="${primary ? 'background:#1a4fc4;color:#fff;border:0;' : 'background:#fff;color:#185FA5;border:1px solid #c9d3ea;'}padding:8px 16px;border-radius:6px;font-size:15px;font-weight:600;cursor:pointer;">${label}</button></form>`

async function titles(fps: string[]): Promise<string> {
  const { data } = await createServiceClient().from('trend_items').select('title, source').in('fingerprint', fps)
  const seen = new Set<string>()
  const rows = (data ?? []).filter(r => !seen.has(r.title) && seen.add(r.title))
  return rows.length ? `<ul>${rows.map(r => `<li><strong>${escapeHtml(r.title)}</strong></li>`).join('')}</ul>` : ''
}

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams
  const fps = q.getAll('fp'), exp = Number(q.get('exp')), sig = q.get('sig') ?? ''
  const bad = check(fps, exp, sig)
  if (bad) return bad
  return page('Ignore this in future digests?', `${await titles(fps)}<p>It won’t be suggested or listed again.</p>${form(fps, exp, sig, 'ignore', 'Ignore it', true)}`)
}

export async function POST(req: Request) {
  const f = await req.formData()
  const fps = f.getAll('fp').map(String), exp = Number(f.get('exp')), sig = String(f.get('sig') ?? '')
  const action = f.get('action') === 'restore' ? 'restore' : 'ignore'
  const bad = check(fps, exp, sig)
  if (bad) return bad
  const db = createServiceClient()
  const status = action === 'ignore' ? 'ignored' : 'sent'
  // Undo removes the placeholder rows an ignore added (no data: never in a digest), so those
  // kinds can still appear later.
  if (action === 'restore') await db.from('trend_items').delete().in('fingerprint', fps).is('data', null)
  const { data, error } = await db.from('trend_items').update({ status }).in('fingerprint', fps).select('fingerprint')
  if (error) return page('Couldn’t change it', `<p>${escapeHtml(error.message)}</p><p>Try again in a minute.</p>`, 500)
  // A topic's other kinds (e.g. it was Rising, later Weak) may not have rows yet: add them as
  // ignored so they stay out too.
  if (action === 'ignore') {
    const have = new Set((data ?? []).map(r => r.fingerprint))
    const missing = fps.filter(fp => !have.has(fp)).map(fp => ({ fingerprint: fp, source: fp.startsWith('gsc:') ? `gsc-${fp.split(':')[1]}` : 'ignored', title: fp.startsWith('gsc:') ? fp.split(':').slice(2).join(':') : fp, status: 'ignored' }))
    if (missing.length) await db.from('trend_items').upsert(missing, { onConflict: 'fingerprint' })
  }
  const list = await titles(fps)
  return action === 'ignore'
    ? page('Ignored', `${list}<p>It won’t appear in the trend digest again.</p>${form(fps, exp, sig, 'restore', 'Undo', false)}`)
    : page('Restored', `${list}<p>It’s back to normal: it stays out of digests only because it was already sent.</p>${form(fps, exp, sig, 'ignore', 'Ignore it again', false)}`)
}
