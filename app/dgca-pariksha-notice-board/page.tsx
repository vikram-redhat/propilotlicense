import Link from 'next/link'
import LandingHeader from '@/components/LandingHeader'
import Breadcrumbs from '@/components/Breadcrumbs'
import SiteFooter from '@/components/SiteFooter'
import { buildMetadata } from '@/lib/metadata'
import { formatLongDate, formatShortDate } from '@/lib/dgca-exams'
import { getLastChecked } from '@/lib/dgca-results'
import { EXAM_DATES_PATH, EXAM_RESULTS_PATH, UPDATES_PATH } from '@/lib/dgca-updates'
import { NOTICE_BOARD_PATH, pilotNotices, type BoardNotice, type NoticeType } from '@/lib/notice-board'

// DGCA's latest Pilot-board notices from the Pariksha portal, as the twice-daily notice check
// saw them (lib/notice-board.ts). Revalidated after every successful check, and hourly as a
// fallback. Clicks on the notices are tracked as cta_location "notice-board".
export const revalidate = 3600

const H1 = 'DGCA Pariksha Notice Board: Latest Pilot Notices'
export const metadata = buildMetadata({
  title: H1,
  description: "DGCA's latest Pariksha notices for pilots: results, admit cards, venue lists and exam schedules, newest first. Checked against DGCA twice a day.",
  path: NOTICE_BOARD_PATH,
})

const TYPE_STYLE: Record<NoticeType, React.CSSProperties> = {
  Result: { background: 'var(--clr-correct-bg)', color: 'var(--clr-correct)' },
  'Admit card': { background: 'var(--clr-pri-light)', color: 'var(--clr-primary)' },
  Venue: { background: 'var(--clr-pri-light)', color: 'var(--clr-primary)' },
  Schedule: { background: 'var(--clr-amber-light)', color: '#7a5200' },
  Other: { background: 'var(--clr-surf-alt)', color: 'var(--clr-text-med)' },
}

function Row({ n }: { n: BoardNotice }) {
  return (
    <li style={{ display: 'flex', gap: 14, padding: '14px 0', borderTop: '1px solid var(--clr-border)', alignItems: 'flex-start' }}>
      <div style={{ width: 92, flexShrink: 0, fontSize: 13, color: 'var(--clr-text-med)', paddingTop: 2 }}>{formatShortDate(n.firstSeen)}</div>
      <div style={{ minWidth: 0 }}>
        <span style={{ display: 'inline-block', fontSize: 11, fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase', borderRadius: 5, padding: '2px 7px', marginBottom: 4, ...TYPE_STYLE[n.type] }}>
          {n.type}
        </span>
        <div>
          <a href={n.url} target="_blank" rel="noopener noreferrer" data-cta="notice-board" data-cta-variant={n.type.toLowerCase().replace(' ', '-')}
            style={{ fontSize: 15, fontWeight: 600, color: 'var(--clr-text)', textDecoration: 'none', overflowWrap: 'anywhere' }}>
            {n.title} <span style={{ color: 'var(--clr-primary)', fontWeight: 500, whiteSpace: 'nowrap' }}>(PDF) →</span>
          </a>
        </div>
      </div>
    </li>
  )
}

export default async function NoticeBoardPage() {
  const [notices, lastChecked] = await Promise.all([
    pilotNotices(20).catch(e => { console.error('[notice-board]', e); return null }),
    getLastChecked(),
  ])
  const p = { fontSize: 16, color: 'var(--clr-text-med)', lineHeight: 1.65, marginBottom: 12 }
  const a = { color: 'var(--clr-primary)', fontWeight: 600, textDecoration: 'none' }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--clr-surface)', color: 'var(--clr-text)' }}>
      <LandingHeader isLoggedIn={false} name={null} />

      <main style={{ maxWidth: 800, margin: '0 auto', padding: '40px 20px 96px' }}>
        <Breadcrumbs items={[{ name: 'Home', href: '/' }, { name: 'DGCA Updates', href: UPDATES_PATH }, { name: 'Pariksha notice board' }]} />

        <h1 style={{ fontFamily: 'var(--font-outfit),sans-serif', fontSize: 32, fontWeight: 700, letterSpacing: '-0.5px', lineHeight: 1.2, marginBottom: 12 }}>
          {H1}
        </h1>
        <p style={p}>
          These are DGCA&apos;s own notices from the Pilot board of the Pariksha portal, newest first, with the date we first saw each one. We check the board twice a day. Each link opens DGCA&apos;s PDF.
        </p>
        <p style={p}>
          Results are in each candidate&apos;s own Pariksha login: a result notice says a session&apos;s results are out, not your marks. <Link href={EXAM_RESULTS_PATH} style={a}>How to check your DGCA result →</Link>
        </p>
        <p style={{ fontSize: 13, color: 'var(--clr-text-med)', marginBottom: 8 }}>
          Last checked against DGCA: {formatLongDate(lastChecked)}
        </p>

        {notices?.length
          ? <ul style={{ listStyle: 'none', padding: 0, margin: '20px 0 0' }}>{notices.map(n => <Row key={n.url} n={n} />)}</ul>
          : <p style={{ fontSize: 14, color: 'var(--clr-text-med)', marginTop: 20 }}>The notices can&apos;t be shown right now. See them on <a href="https://pariksha.dgca.gov.in" style={a}>pariksha.dgca.gov.in</a>.</p>}

        <p style={{ fontSize: 14, color: 'var(--clr-text-med)', marginTop: 32 }}>
          Exam dates and centres: <Link href={EXAM_DATES_PATH} style={a}>DGCA exam dates →</Link> · Everything in one place: <Link href={UPDATES_PATH} style={a}>All DGCA updates →</Link>
        </p>
        <p style={{ fontSize: 12, color: 'var(--clr-text-med)', marginTop: 24 }}>
          ProPilotLicence.com is not affiliated with DGCA. Always confirm on <a href="https://pariksha.dgca.gov.in" style={{ color: 'var(--clr-primary)' }}>pariksha.dgca.gov.in</a>.
        </p>
      </main>

      <SiteFooter />
    </div>
  )
}
