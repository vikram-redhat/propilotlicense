import LandingHeader from '@/components/LandingHeader'
import { getHeaderAuthState } from '@/lib/supabase-server'
import { questionTotalsOrFallback, roundedTotal } from '@/lib/live-counts'
import SiteFooter from '@/components/SiteFooter'
import { ArticleSchema } from '@/components/schema/ArticleSchema'
import { buildMetadata } from '@/lib/metadata'
import { Breadcrumb } from '@/components/guides/ArticleKit'
import A320SeriesNav from '@/components/guides/A320SeriesNav'
import A320InlineCta from '@/components/guides/A320InlineCta'
import { a320PracticeHref } from '@/lib/a320-series'
import { ARTICLE_HEAD, ARTICLE_BODY, ARTICLE_BODY_2 } from './articleBody'
import styles from './styles.module.css'
import { getPost } from '@/lib/guides'

// Dates come from the guide registry, so the Article schema and the sitemap agree.
const POST = getPost('a320-systems', 'a320-flight-controls')!

export const metadata = buildMetadata({
  title: 'A320 Flight Controls: Normal, Alternate and Direct Law',
  description:
    'Every Normal law protection listed, what Alternate law keeps and loses with and without protections, and Direct law handling technique. ECAM messages and diagrams.',
  path: '/guides/dgca-exam-guides/a320-flight-controls',
})

export default async function A320FlightControlsPage() {
  const [{ isLoggedIn, name }, totals] = await Promise.all([getHeaderAuthState(), questionTotalsOrFallback()])
  const practiceHref = a320PracticeHref(isLoggedIn)
  return (
    <div style={{ minHeight: '100vh', background: 'var(--clr-surface)', color: 'var(--clr-text)' }}>
      <ArticleSchema
        title="A320 Flight Controls — Fly-by-Wire, Normal Law, Alternate Law, Direct Law and the Sidestick"
        description="The complete A320 flight controls guide for ATPL and type rating candidates. Fly-by-wire architecture, ELAC/SEC/FAC computers, Normal, Alternate and Direct law, sidestick priority logic and dual input handling."
        url="https://www.propilotlicence.com/guides/dgca-exam-guides/a320-flight-controls"
        publishedAt={POST.publishedAt}
        updatedAt={POST.updatedAt}
      />
      <LandingHeader isLoggedIn={isLoggedIn} name={name} />

      <div style={{ maxWidth: 800, margin: '0 auto', padding: '32px 24px 0' }}>
        <Breadcrumb seriesSlug="a320-systems" seriesLabel="A320 Systems" current="A320 Flight Controls" />
      </div>

      <main className={styles.wrap} style={{ paddingTop: 8 }}>
        <div dangerouslySetInnerHTML={{ __html: ARTICLE_HEAD }} />
        <A320SeriesNav currentSlug="a320-flight-controls" />
        <A320InlineCta href={practiceHref} />
        <div dangerouslySetInnerHTML={{ __html: ARTICLE_BODY }} />
        <A320InlineCta href={practiceHref} />
        <div dangerouslySetInnerHTML={{ __html: ARTICLE_BODY_2.replace('{{TOTAL_QUESTIONS}}', roundedTotal(totals.all)).replace('{{PRACTICE_HREF}}', practiceHref) }} />
      </main>

      <SiteFooter />
    </div>
  )
}
