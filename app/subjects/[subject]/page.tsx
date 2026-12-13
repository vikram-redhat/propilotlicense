import SampleQuestionsLink from '@/components/SampleQuestionsLink'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import LandingHeader from '@/components/LandingHeader'
import Breadcrumbs from '@/components/Breadcrumbs'
import SiteFooter from '@/components/SiteFooter'
import { CourseSchema } from '@/components/schema/CourseSchema'
import { FAQSchema } from '@/components/schema/FAQSchema'
import { buildMetadata } from '@/lib/metadata'
import { SUBJECTS, getSubjectBySlug } from '@/lib/subjects'
import { bookChapterPracticeOrNull, questionTotals } from '@/lib/live-counts'
import HumanPerformanceCard from '@/components/HumanPerformanceCard'
import { HUMAN_PERFORMANCE } from '@/lib/human-performance'
import { BOOK_SLUG as IC_JOSHI_SLUG, loadIcJoshiSyllabus, namedChapterList } from '@/lib/ic-joshi-syllabus'
import BvnNotice from '@/components/BvnNotice'
import { FREE_TIER_LINE } from '@/lib/subscription'

// Question counts are live; re-render hourly (a failed refresh keeps the last good page).
export const revalidate = 3600

export function generateStaticParams() {
  return SUBJECTS.map((s) => ({ subject: s.slug }))
}

export async function generateMetadata({ params }: { params: Promise<{ subject: string }> }) {
  const { subject: slug } = await params
  const subject = getSubjectBySlug(slug)
  if (!subject) return {}
  return buildMetadata({
    title: `DGCA CPL ${subject.title} Practice Questions — ${((await questionTotals()).bySubject[subject.code] ?? 0).toLocaleString()} Questions | ProPilotLicence`,
    description: subject.description,
    path: `/subjects/${slug}`,
  })
}

export default async function SubjectPage({ params }: { params: Promise<{ subject: string }> }) {
  const { subject: slug } = await params
  const subject = getSubjectBySlug(slug)
  if (!subject) notFound()
  const questionCount = (await questionTotals()).bySubject[subject.code] ?? 0
  const isAirRegs = subject.slug === 'air-regulations'
  const hp = isAirRegs ? await bookChapterPracticeOrNull(HUMAN_PERFORMANCE.bookSlug, HUMAN_PERFORMANCE.chapterId) : null

  // Meteorology: high-yield topics and the FAQ's chapter list follow the Captain Panel's
  // exam weights (High chapters, the book's names). The same FAQ array feeds the visible
  // section and the FAQPage schema, so they stay identical.
  const high = subject.primaryBookSlug === IC_JOSHI_SLUG
    ? (await loadIcJoshiSyllabus()).filter(c => c.weight === 'High')
    : null
  // Chapter names link to their chapter page where one exists (same rule as the
  // related-chapter links on chapter pages).
  const topics: { name: string; href: string | null }[] = high
    ? high.map(c => ({ name: c.name, href: c.href }))
    : subject.topicsHighYield.map(name => ({ name, href: null }))
  const faqs = subject.faqs.map(f => ({
    q: f.q,
    a: high ? f.a.replace('{{HIGH_CHAPTERS}}', `Chapters ${namedChapterList(high)}`) : f.a,
  }))
  // Visible FAQ answers: the same text as the schema, with chapter names linked.
  const linkStyle = { color: 'var(--clr-primary)', textDecoration: 'underline', textUnderlineOffset: 2 }
  const faqBody = subject.faqs.map(f => {
    if (!high || !f.a.includes('{{HIGH_CHAPTERS}}')) return null
    const [before, after] = f.a.split('{{HIGH_CHAPTERS}}')
    return (
      <>
        {before}Chapters{' '}
        {high.map((c, i) => (
          <span key={c.number}>
            {i > 0 && (i === high.length - 1 ? ' and ' : ', ')}
            {c.number} ({c.href ? <Link href={c.href} style={linkStyle}>{c.name}</Link> : c.name})
          </span>
        ))}
        {after}
      </>
    )
  })

  const url = `https://www.propilotlicence.com/subjects/${subject.slug}`

  return (
    <div style={{ minHeight: '100vh', background: 'var(--clr-surface)', color: 'var(--clr-text)' }}>
      <CourseSchema name={`DGCA CPL ${subject.title}`} description={subject.description} url={url} />
      <FAQSchema faqs={faqs} />
      <LandingHeader isLoggedIn={false} name={null} />

      <main style={{ maxWidth: 800, margin: '0 auto', padding: '48px 20px 96px' }}>

        {/* Breadcrumb */}
        <Breadcrumbs items={[{ name: 'Subjects', href: '/subjects' }, { name: subject.title }]} />

        <h1 style={{ fontFamily: 'var(--font-outfit),sans-serif', fontSize: 32, fontWeight: 700, color: 'var(--clr-text)', letterSpacing: '-0.5px', lineHeight: 1.2, marginBottom: 12 }}>
          DGCA CPL {subject.title}
        </h1>
        {isAirRegs && <BvnNotice style={{ marginBottom: 16 }} />}
        <SampleQuestionsLink slug={subject.slug} from={`subject-${subject.slug}`} />
        <p style={{ fontSize: 16, color: 'var(--clr-text-med)', lineHeight: 1.65, marginBottom: 32 }}>
          {subject.description}
        </p>
        {isAirRegs && <HumanPerformanceCard chapter={hp} variant="highlight" />}

        {/* Stats strip */}
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 40 }}>
          {[
            { label: 'Practice questions', value: questionCount.toLocaleString() },
            { label: 'Exam questions', value: `${subject.examQuestions}` },
            { label: 'Exam time', value: `${subject.examMinutes} min` },
            { label: 'Pass mark', value: `${subject.passMarkPct}%` },
          ].map(({ label, value }) => (
            <div key={label} style={{ background: 'var(--clr-surf-alt)', border: '1px solid var(--clr-border)', borderRadius: 8, padding: '10px 16px', minWidth: 100 }}>
              <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--clr-primary)', fontFamily: 'var(--font-outfit),sans-serif' }}>{value}</div>
              <div style={{ fontSize: 11, color: 'var(--clr-text-med)', marginTop: 2 }}>{label}</div>
            </div>
          ))}
        </div>

        {/* High-yield topics */}
        <section style={{ marginBottom: 40 }}>
          <h2 style={{ fontFamily: 'var(--font-outfit),sans-serif', fontSize: 20, fontWeight: 700, color: 'var(--clr-text)', marginBottom: 12 }}>
            High-yield topics
          </h2>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {topics.map((t) => {
              const chip = { fontSize: 13, fontWeight: 500, color: 'var(--clr-primary)', background: 'var(--clr-pri-light)', borderRadius: 20, padding: '4px 12px', border: '1px solid var(--clr-border)' }
              return t.href
                ? <Link key={t.name} href={t.href} style={{ ...chip, textDecoration: 'underline', textUnderlineOffset: 2 }}>{t.name}</Link>
                : <span key={t.name} style={chip}>{t.name}</span>
            })}
          </div>
        </section>

        {/* Primary book */}
        {subject.primaryBookSlug && (
          <section style={{ marginBottom: 40 }}>
            <h2 style={{ fontFamily: 'var(--font-outfit),sans-serif', fontSize: 20, fontWeight: 700, color: 'var(--clr-text)', marginBottom: 12 }}>
              DGCA-prescribed textbook
            </h2>
            <Link
              href={`/books/${subject.primaryBookSlug}`}
              style={{ display: 'block', textDecoration: 'none', background: 'var(--clr-surface)', border: '1px solid var(--clr-border)', borderRadius: 10, padding: '16px 20px' }}
            >
              <div style={{ fontWeight: 600, fontSize: 15, color: 'var(--clr-text)', marginBottom: 2 }}>{subject.primaryBookLabel}</div>
              <div style={{ fontSize: 13, color: 'var(--clr-primary)', fontWeight: 500 }}>
                View chapter-by-chapter breakdown and practice questions →
              </div>
            </Link>
          </section>
        )}

        {/* CTA */}
        <div style={{ background: 'var(--clr-hero)', borderRadius: 14, padding: '28px 24px', marginBottom: 48, textAlign: 'center' }}>
          <div style={{ fontFamily: 'var(--font-outfit),sans-serif', fontSize: 20, fontWeight: 700, color: '#fff', marginBottom: 8 }}>
            Start practising {subject.shortTitle}
          </div>
          <p style={{ fontSize: 14, color: 'rgba(255,255,255,0.72)', marginBottom: 20 }}>
            {questionCount.toLocaleString()} practice questions, each citing its source. {FREE_TIER_LINE}
          </p>
          <Link
            href="/login"
            data-cta="subject_page"
            style={{ display: 'inline-block', background: 'var(--clr-amber)', color: '#fff', fontWeight: 700, fontSize: 15, padding: '12px 28px', borderRadius: 8, textDecoration: 'none', fontFamily: 'var(--font-outfit),sans-serif' }}
          >
            Practise free
          </Link>
        </div>

        {/* FAQs */}
        <section>
          <h2 style={{ fontFamily: 'var(--font-outfit),sans-serif', fontSize: 22, fontWeight: 700, color: 'var(--clr-text)', marginBottom: 20 }}>
            Frequently asked questions
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
            {faqs.map((faq, i) => (
              <div
                key={i}
                style={{ padding: '20px 0', borderBottom: i < faqs.length - 1 ? '1px solid var(--clr-border)' : 'none' }}
              >
                <div style={{ fontWeight: 600, fontSize: 15, color: 'var(--clr-text)', marginBottom: 8 }}>{faq.q}</div>
                <div style={{ fontSize: 14, lineHeight: 1.7, color: 'var(--clr-text-med)' }}>{faqBody[i] ?? faq.a}</div>
              </div>
            ))}
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  )
}
