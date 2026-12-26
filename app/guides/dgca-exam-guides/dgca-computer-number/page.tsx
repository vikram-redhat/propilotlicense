import LandingHeader from '@/components/LandingHeader'
import SiteFooter from '@/components/SiteFooter'
import { ArticleSchema } from '@/components/schema/ArticleSchema'
import { FAQSchema } from '@/components/schema/FAQSchema'
import { buildMetadata } from '@/lib/metadata'
import { Breadcrumb } from '@/components/guides/ArticleKit'
import { faqsFromHtml } from '@/lib/chapter-pages'
import { getPost } from '@/lib/guides'
import { ARTICLE_HTML } from './articleBody'
import styles from '../dgca-exam-dates/styles.module.css'

const POST = getPost('dgca-exam-guides', 'dgca-computer-number')!
const PATH = '/guides/dgca-exam-guides/dgca-computer-number'

export const metadata = buildMetadata({
  title: POST.metaTitle,
  description: POST.metaDescription,
  path: PATH,
})

// Static page. The header corrects its login state client-side.
export default function DgcaComputerNumberPage() {
  return (
    <div style={{ minHeight: '100vh', background: 'var(--clr-surface)', color: 'var(--clr-text)' }}>
      {/* Not reviewed by the Captain Panel (no reviewedBy in lib/guides.ts), so no reviewer in the schema. */}
      <ArticleSchema
        title={POST.title}
        description={POST.metaDescription}
        url={`https://www.propilotlicence.com${PATH}`}
        publishedAt={POST.publishedAt}
        updatedAt={POST.updatedAt}
        reviewedBy={POST.reviewedBy ?? null}
      />
      <FAQSchema faqs={faqsFromHtml(ARTICLE_HTML)} />
      <LandingHeader isLoggedIn={false} name={null} />

      <div style={{ maxWidth: 800, margin: '0 auto', padding: '32px 24px 0' }}>
        <Breadcrumb seriesSlug="dgca-exam-guides" seriesLabel="DGCA Exam Guides" current="DGCA Computer Number" />
      </div>

      <main className={styles.wrap} style={{ paddingTop: 8 }}>
        <div dangerouslySetInnerHTML={{ __html: ARTICLE_HTML }} />
      </main>

      <SiteFooter />
    </div>
  )
}
