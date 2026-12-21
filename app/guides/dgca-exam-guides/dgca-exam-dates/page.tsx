import LandingHeader from '@/components/LandingHeader'
import SiteFooter from '@/components/SiteFooter'
import { ArticleSchema } from '@/components/schema/ArticleSchema'
import { FAQSchema } from '@/components/schema/FAQSchema'
import { buildMetadata } from '@/lib/metadata'
import { Breadcrumb } from '@/components/guides/ArticleKit'
import { faqsFromHtml } from '@/lib/chapter-pages'
import { getPost } from '@/lib/guides'
import {
  DGCA_EXAMS, dgcaExamGuideUpdatedAt, SESSION_TYPE_LABEL, calendarYears, escapeHtml, formatLongDate, formatRange, formatRangeLong,
  isTheoryResult, latestResults, portalStatus, resultSessionName, sessionById, sessionsInYear, todayInIndia, upcomingSessions, type ExamSession,
} from '@/lib/dgca-exams'
import { getDgcaResults, getLastChecked } from '@/lib/dgca-results'
import { refreshExamData } from '@/lib/dgca-sessions'
import { EXAM_RESULTS_PATH } from '@/lib/dgca-updates'
import { ARTICLE_HTML } from './articleBody'
import styles from './styles.module.css'

const POST = getPost('dgca-exam-guides', 'dgca-exam-dates')!
const PATH = '/guides/dgca-exam-guides/dgca-exam-dates'

// Next exams and portal statuses depend on today's date in India. Re-rendered hourly, so they
// roll over within an hour of midnight IST without a deploy; the header corrects its login
// state client-side.
export const revalidate = 3600

export const metadata = buildMetadata({ title: POST.metaTitle, description: POST.metaDescription, path: PATH })

const e = escapeHtml

// "21–23 January", "29 January–2 February": running text, no year.
function dayMonthRange(start: string, end: string): string {
  const f = (d: string, month: boolean) => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', ...(month ? { month: 'long' } : {}), timeZone: 'UTC' })
  return start.slice(5, 7) === end.slice(5, 7) ? `${f(start, false)}–${f(end, true)}` : `${f(start, true)}–${f(end, true)}`
}

function sessionsTable(rows: ExamSession[], last: { head: string; cell: (s: ExamSession) => string }): string {
  return `  <table class="data-table">
    <thead><tr><th>Session</th><th>Type</th><th>Exam dates</th><th>${last.head}</th></tr></thead>
    <tbody>
${rows.map(s => `      <tr><td>${e(s.name)}</td><td>${SESSION_TYPE_LABEL[s.type]}</td><td class="mono">${formatRange(s.examStart, s.examEnd)}</td><td>${e(last.cell(s))}</td></tr>`).join('\n')}
    </tbody>
  </table>`
}

function calendarRegion(year: number, url: string | null, today: string): string {
  const table = sessionsTable(sessionsInYear(year), { head: 'Status', cell: s => (s.examEnd < today ? 'Completed' : 'Upcoming') })
  return url ? `${table}\n  <p><a href="${e(url)}">DGCA's ${year} exam calendar (PDF)</a></p>` : table
}

export default async function DgcaExamDatesPage() {
  // Live sessions and calendars from Supabase first: everything below reads them.
  await refreshExamData()
  const today = todayInIndia()
  const [lastChecked, results] = await Promise.all([getLastChecked(), getDgcaResults()])

  const nextExams = sessionsTable(upcomingSessions(today).slice(0, 4), { head: 'Portal', cell: s => portalStatus(s, today) })

  // One row per city, centres in the order DGCA lists them.
  const byCity = new Map<string, string[]>()
  for (const c of DGCA_EXAMS.venues.centres) byCity.set(c.city, [...(byCity.get(c.city) ?? []), c.centre])
  const venueSession = sessionById(DGCA_EXAMS.venues.session)?.name ?? DGCA_EXAMS.venues.session
  const cities = [...byCity.keys()].sort((a, b) => a.localeCompare(b))
  const centresFaq = e(`For ${venueSession}, DGCA's Flight Crew centres are in ${cities.slice(0, -1).join(', ')} and ${cities.at(-1)}. Centres change by session; your admit card gives the exact address.`)
  const venues = `  <table class="data-table">
    <thead><tr><th>City</th><th>Centre</th></tr></thead>
    <tbody>
${[...byCity].sort(([a], [b]) => a.localeCompare(b)).map(([city, centres]) => `      <tr><td>${e(city)}</td><td>${e(centres.join('; '))}</td></tr>`).join('\n')}
    </tbody>
  </table>
  <p><a href="${e(DGCA_EXAMS.venues.url)}">DGCA's venue list for ${e(venueSession)} (PDF)</a></p>`

  const { current, next, nextYear } = calendarYears(today)
  const calYear = current?.year ?? Number(today.slice(0, 4))
  // Until next year's calendar is published: how the year before opened, from the data. Replaced
  // by the real calendar (and the January FAQ by its January sessions) once it's published.
  const prev = sessionsInYear(nextYear - 1)
  const firstOf = (type: ExamSession['type']) => prev.find(x => x.type === type)
  const [olode, fir, reg] = [firstOf('olode'), firstOf('fir_afir'), firstOf('regular')]
  const notYet = `DGCA hasn't published the ${nextYear} exam calendar yet.${olode && fir && reg
    ? ` In ${nextYear - 1}, the year opened with ${olode.name.replace(` of ${nextYear - 1}`, '')} on ${dayMonthRange(olode.examStart, olode.examEnd)} and ${fir.name.replace(' Oral', '').replace(` of ${nextYear - 1}`, '')} on ${dayMonthRange(fir.examStart, fir.examEnd)}, and the first regular session was ${dayMonthRange(reg.examStart, reg.examEnd)}. ${nextYear} dates may differ.`
    : ''} We check DGCA's notice board twice a day and will add the ${nextYear} dates here the day they're published.`
  const calendarNextYear = next
    ? `  <h2>DGCA exam calendar ${next.year}</h2>\n${calendarRegion(next.year, next.url, today)}`
    : `  <h2>DGCA exam dates ${nextYear} (January ${nextYear} attempt)</h2>\n  <p>${e(notYet)}</p>`
  // Once next year's calendar is published: how it opens and the first regular session.
  const nextSessions = next ? sessionsInYear(next.year) : []
  const firstNext = (type: ExamSession['type']) => nextSessions.find(x => x.type === type)
  const openers = (['olode', 'fir_afir', 'regular'] as const).map(firstNext).filter((x): x is ExamSession => !!x)
  const calendarReleaseFaq = `  <p class="faq-q">When will the DGCA ${nextYear} exam calendar be released?</p>
  <p>${e(next
    ? `DGCA has published it. ${nextYear} has ${nextSessions.filter(x => x.type === 'regular').length} regular sessions, ${nextSessions.filter(x => x.type === 'olode').length} on-demand sessions and ${nextSessions.filter(x => x.type === 'fir_afir').length} FIR/AFIR oral sessions. The first are ${openers.map(x => `${x.name.replace(` of ${nextYear}`, '')} (${dayMonthRange(x.examStart, x.examEnd)})`).join(', ')}. See the ${nextYear} calendar above for every session.`
    : "DGCA hasn't published it yet. It usually appears around the turn of the year, and we'll add it to this page as soon as it's out.")}</p>`
  const january = next ? sessionsInYear(next.year).filter(x => x.examStart.slice(5, 7) === '01') : []
  const januaryFaq = `  <p class="faq-q">When is the DGCA January ${nextYear} attempt?</p>
  <p>${e(next
    ? (january.length ? `${january.map(x => `${x.name}: ${formatRangeLong(x.examStart, x.examEnd)}`).join('; ')}. See the ${next.year} calendar above for every session.` : `DGCA's ${next.year} calendar has no sessions in January. See the calendar above for the first sessions of the year.`)
    : notYet)}</p>`

  // "When are the DGCA on-demand (OLODE) exams?": the OLODE sessions of the latest year whose
  // OLODE sessions have all finished, then the next upcoming one (or that it isn't out yet).
  const olodeYears = [...new Set(DGCA_EXAMS.sessions.filter(x => x.type === 'olode').map(x => Number(x.examStart.slice(0, 4))))].sort((a, b) => b - a)
  const olodePastYear = olodeYears.find(y => sessionsInYear(y).filter(x => x.type === 'olode').every(x => x.examEnd < today))
  const olodePast = olodePastYear ? sessionsInYear(olodePastYear).filter(x => x.type === 'olode') : []
  const olodeNext = upcomingSessions(today, 'olode')[0]
  const olodeFaq = `  <p class="faq-q">When are the DGCA on-demand (OLODE) exams?</p>
  <p>${e([
    olodePast.length ? `In ${olodePastYear}, DGCA ran ${olodePast.length} on-demand (OLODE) sessions: ${olodePast.map(x => `${x.name.replace(` of ${olodePastYear}`, '')} (${dayMonthRange(x.examStart, x.examEnd)})`).join(', ')}.` : '',
    olodeNext
      ? `The next is ${olodeNext.name}, from ${formatRangeLong(olodeNext.examStart, olodeNext.examEnd)}.`
      // Until next year's calendar is approved, the next-year line says it instead.
      : next ? "DGCA hasn't published the next on-demand dates yet. OLODE sessions run eight times a year; we'll list them here as soon as they're out." : '',
    // Goes away once next year's calendar is approved.
    next ? '' : `The ${nextYear} on-demand dates will be listed here once DGCA publishes them.`,
  ].filter(Boolean).join(' '))}</p>`

  // The first FAQ answer names the next regular session. The FAQ schema is built from this
  // HTML after it's filled in, so the visible answer and the schema always match.
  const regular = upcomingSessions(today, 'regular')[0]
  const nextRegular = regular
    ? `The next DGCA CPL and ATPL theory exams are ${e(regular.name)}, from ${formatRangeLong(regular.examStart, regular.examEnd)}.`
    : `The next regular session will be listed here once DGCA publishes its ${nextYear} calendar.`

  // Near the top: free practice for the next regular session, through signup to /subjects.
  const topCta = regular
    ? `  <div class="callout blue"><a href="/signup?next=/subjects" data-cta="exam-dates-top"><strong>Sitting ${e(regular.name)}? Practise your papers free →</strong></a></div>\n`
    : ''
  // Under the next-exams table: the newest written (theory) result we've seen, orals left out,
  // linking to the results guide.
  const newest = latestResults(results).find(isTheoryResult)
  const latestLine = `  <p><strong>Latest results:</strong> <a href="${EXAM_RESULTS_PATH}" data-cta="exam-dates-results">${newest ? `${e(resultSessionName(newest))} and other sessions` : 'DGCA exam results'} →</a></p>`

  const html = ARTICLE_HTML
    .replace('{{LAST_CHECKED}}', formatLongDate(lastChecked))
    .replace('{{TOP_CTA}}', topCta)
    .replace('{{LATEST_RESULTS}}', latestLine)
    .replace('{{NEXT_EXAMS}}', nextExams)
    .replace('{{VENUE_SESSION}}', e(venueSession))
    .replace('{{VENUES}}', venues)
    .replaceAll('{{CAL_YEAR}}', String(calYear))
    .replace('{{CALENDAR}}', calendarRegion(calYear, current?.url ?? null, today))
    .replace('{{CALENDAR_NEXT_YEAR}}', calendarNextYear)
    .replace('{{NEXT_REGULAR}}', nextRegular)
    .replace('{{JANUARY_FAQ}}', januaryFaq)
    .replace('{{OLODE_FAQ}}', olodeFaq)
    .replace('{{CENTRES_FAQ}}', centresFaq)
    .replace('{{CALENDAR_RELEASE_FAQ}}', calendarReleaseFaq)

  return (
    <div style={{ minHeight: '100vh', background: 'var(--clr-surface)', color: 'var(--clr-text)' }}>
      <ArticleSchema
        title={POST.title}
        description={POST.metaDescription}
        url={`https://www.propilotlicence.com${PATH}`}
        publishedAt={POST.publishedAt}
        updatedAt={dgcaExamGuideUpdatedAt(POST.updatedAt, lastChecked)}
      />
      <FAQSchema faqs={faqsFromHtml(html)} />
      <LandingHeader isLoggedIn={false} name={null} />

      <div style={{ maxWidth: 800, margin: '0 auto', padding: '32px 24px 0' }}>
        <Breadcrumb seriesSlug="dgca-exam-guides" seriesLabel="DGCA Exam Guides" current="DGCA exam dates" />
      </div>

      <main className={styles.wrap} style={{ paddingTop: 8 }}>
        <div dangerouslySetInnerHTML={{ __html: html }} />
      </main>

      <SiteFooter />
    </div>
  )
}
