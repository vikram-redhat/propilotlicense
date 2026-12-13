import LandingHeader from '@/components/LandingHeader'
import { getHeaderAuthState } from '@/lib/supabase-server'
import SiteFooter from '@/components/SiteFooter'
import { ArticleSchema } from '@/components/schema/ArticleSchema'
import { FAQSchema } from '@/components/schema/FAQSchema'
import { buildMetadata } from '@/lib/metadata'
import { applyInForce } from '@/lib/niyam'
import { ARTS_GUIDE_SWAPS } from '@/lib/niyam-swaps'
import { Breadcrumb } from '@/components/guides/ArticleKit'
import { faqsFromHtml } from '@/lib/chapter-pages'
import { getPost } from '@/lib/guides'
import { ARTICLE_HTML } from './articleBody'
import styles from './styles.module.css'

// Dates come from the guide registry, so the Article schema and the sitemap agree.
const POST = getPost('become-a-pilot', 'arts-commerce-to-pilot')!
const PATH = '/guides/become-a-pilot/arts-commerce-to-pilot'
const H1 = 'Can Arts or Commerce Students Become Pilots in India?'

// At request time: the description and dates switch when the Niyam comes into force (lib/niyam.ts).
export async function generateMetadata() {
  return buildMetadata({ title: POST.metaTitle, description: POST.metaDescription, path: PATH })
}

// The visible "Updated" date comes from updatedAt, and the future-tense sentences switch once
// the Niyam is in force (ARTS_GUIDE_SWAPS, lib/niyam-swaps.ts): both per request, not at start-up.
const pageHtml = () => applyInForce(ARTICLE_HTML.replace('{{UPDATED}}',
  new Date(POST.updatedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })), ARTS_GUIDE_SWAPS, PATH)

export default async function ArtsCommerceToPilotPage() {
  const { isLoggedIn, name } = await getHeaderAuthState()
  // "Start practising →": signup first when logged out, then the subjects list.
  const html = pageHtml().replace('{{CTA_HREF}}', isLoggedIn ? '/subjects' : `/signup?next=${encodeURIComponent('/subjects')}`)
  return (
    <div style={{ minHeight: '100vh', background: 'var(--clr-surface)', color: 'var(--clr-text)' }}>
      <ArticleSchema
        title={H1}
        description={POST.metaDescription}
        url={`https://www.propilotlicence.com${PATH}`}
        publishedAt={POST.publishedAt}
        updatedAt={POST.updatedAt}
      />
      {/* Built from the visible FAQ section, so the schema can't drift from the page. */}
      <FAQSchema faqs={faqsFromHtml(html)} />
      <LandingHeader isLoggedIn={isLoggedIn} name={name} />

      <div style={{ maxWidth: 800, margin: '0 auto', padding: '32px 24px 0' }}>
        <Breadcrumb seriesSlug="become-a-pilot" seriesLabel="Become a Pilot" current="Arts or Commerce to Pilot" />
      </div>

      <main className={styles.wrap} style={{ paddingTop: 8 }}>
        <div dangerouslySetInnerHTML={{ __html: html }} />
      </main>

      <SiteFooter />
    </div>
  )
}
