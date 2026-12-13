import SampleQuestionsLink from '@/components/SampleQuestionsLink'
import { applyInForce } from '@/lib/niyam'
import { RK_BALI_FAQ_SWAPS } from '@/lib/niyam-swaps'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import LandingHeader from '@/components/LandingHeader'
import Breadcrumbs from '@/components/Breadcrumbs'
import SiteFooter from '@/components/SiteFooter'
import { CourseSchema } from '@/components/schema/CourseSchema'
import { FAQSchema } from '@/components/schema/FAQSchema'
import { buildMetadata } from '@/lib/metadata'
import { BOOKS, getBookBySlug, type Book } from '@/lib/books'
import { createServiceClient } from '@/lib/supabase'
import { chapterPageHref } from '@/lib/chapter-pages'
import { chapterOwnPage } from '@/lib/human-performance'
import { bookQuestionTotal } from '@/lib/live-counts'
import { isSyllabusBook } from '@/lib/syllabus'
import BvnNotice from '@/components/BvnNotice'
import { FREE_TIER_LINE } from '@/lib/subscription'

// Chapter lists are read from the database; re-fetch hourly.
export const revalidate = 3600

type ChapterRow = { id: string; number: number; title: string; weight: string | null }

const WEIGHT_STYLE: Record<string, { color: string; background: string }> = {
  High:   { color: '#fff',                background: 'var(--clr-primary)' },
  Medium: { color: 'var(--clr-primary)',  background: 'var(--clr-pri-light)' },
  Low:    { color: 'var(--clr-text-med)', background: 'var(--clr-surf-alt)' },
}

// Chapter list + edition. Throws on a database error rather than rendering an empty
// list: at build that fails the deploy, and on revalidation Next keeps serving the
// last good page.
async function loadChapters(book: Book): Promise<{ chapters: ChapterRow[]; edition: string | null }> {
  const supabase = createServiceClient()
  const [chaptersRes, bookRes] = await Promise.all([
    supabase.from('chapters').select('*').eq('book_id', book.sourceBookId).order('sort_order'),
    supabase.from('source_books').select('edition').eq('id', book.sourceBookId).single(),
  ])
  if (chaptersRes.error) throw new Error(`Chapters for ${book.slug}: ${chaptersRes.error.message}`)
  if (!chaptersRes.data?.length) throw new Error(`No chapters found for ${book.slug}`)
  return {
    chapters: chaptersRes.data.map(c => ({ id: c.id, number: c.chapter_number, title: c.chapter_name, weight: c.exam_weight ?? null })),
    edition: bookRes.data?.edition ?? null,
  }
}

// A syllabus book's questions come from all source books, so the copy says they are
// organised by its chapters rather than sourced from it.
function bySyllabus(book: Book): boolean {
  return isSyllabusBook(book.sourceBookId)
}

// "Chapters 2, 4 and 5" (or "Chapter 2") for the chapters with this exam weight.
function chapterList(chapters: ChapterRow[], weight: string): string {
  const numbers = chapters.filter(c => c.weight === weight).map(c => c.number)
  if (numbers.length < 2) return `Chapter ${numbers.join('')}`
  return `Chapters ${numbers.slice(0, -1).join(', ')} and ${numbers.at(-1)}`
}

// A book FAQ answer with its chapter lists filled from the database. [text](href) marks a
// link: the page renders it, the FAQPage schema gets the text alone, so the two match.
function faqAnswer(a: string, chapters: ChapterRow[]): string {
  return a
    .replace('{{HIGH_CHAPTERS}}', chapterList(chapters, 'High'))
    .replace('{{MEDIUM_CHAPTERS}}', chapterList(chapters, 'Medium'))
}
const LINK = /\[([^\]]+)\]\(([^)]+)\)/g
const faqText = (a: string) => a.replace(LINK, '$1')
function FaqAnswer({ text }: { text: string }) {
  const parts: React.ReactNode[] = []
  let last = 0
  for (const m of text.matchAll(LINK)) {
    parts.push(text.slice(last, m.index), <Link key={m.index} href={m[2]} style={{ color: 'var(--clr-primary)', textDecoration: 'underline', textUnderlineOffset: 2 }}>{m[1]}</Link>)
    last = m.index + m[0].length
  }
  parts.push(text.slice(last))
  return <>{parts}</>
}

export function generateStaticParams() {
  return BOOKS.map((b) => ({ book: b.slug }))
}

export async function generateMetadata({ params }: { params: Promise<{ book: string }> }) {
  const { book: slug } = await params
  const book = getBookBySlug(slug)
  if (!book) return {}
  return buildMetadata({
    title: `${book.title} by ${book.authorShort} — DGCA ${book.subjectTitle} Questions | ProPilotLicence`,
    description: bySyllabus(book)
      ? `${(await bookQuestionTotal(slug)).toLocaleString()} ${book.subjectTitle} practice questions organised by ${book.authorShort}’s chapters, with explanations and source citations.`
      : `${(await bookQuestionTotal(slug)).toLocaleString()} practice questions sourced from ${book.title} by ${book.author}. Organised by chapter, with explanations and source citations.`,
    path: `/books/${slug}`,
  })
}

export default async function BookPage({ params }: { params: Promise<{ book: string }> }) {
  const { book: slug } = await params
  const book = getBookBySlug(slug)
  if (!book) notFound()
  const [{ chapters, edition }, questionCount] = await Promise.all([loadChapters(book), bookQuestionTotal(book.slug)])
  // RK Bali's FAQs mention the new rules: switched once they're in force (lib/niyam-swaps.ts).
  const faqs = book.faqs.map(f => ({ q: f.q, a: faqAnswer(book.slug === 'rk-bali-air-regulations' ? applyInForce(f.a, RK_BALI_FAQ_SWAPS.filter(([before]) => f.a.includes(before)), `/books/${book.slug}`) : f.a, chapters) }))

  const url = `https://www.propilotlicence.com/books/${book.slug}`
  const courseDescription = bySyllabus(book)
    ? `${questionCount.toLocaleString()} ${book.subjectTitle} practice questions organised by the chapters of ${book.title} by ${book.author}, with explanations and source citations.`
    : `${questionCount.toLocaleString()} practice questions sourced from ${book.title} by ${book.author}, organised by chapter, with explanations and source citations.`

  return (
    <div style={{ minHeight: '100vh', background: 'var(--clr-surface)', color: 'var(--clr-text)' }}>
      <CourseSchema name={`${book.title} — DGCA ${book.subjectTitle}`} description={courseDescription} url={url} />
      <FAQSchema faqs={faqs.map(f => ({ q: f.q, a: faqText(f.a) }))} />
      <LandingHeader isLoggedIn={false} name={null} />

      <main style={{ maxWidth: 800, margin: '0 auto', padding: '48px 20px 96px' }}>

        {/* Breadcrumb */}
        <Breadcrumbs items={[
          { name: 'Subjects', href: '/subjects' },
          { name: book.subjectTitle, href: `/subjects/${book.subjectSlug}` },
          { name: book.authorShort },
        ]} />

        <div style={{ display: 'inline-block', fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', color: 'var(--clr-primary)', background: 'var(--clr-pri-light)', border: '1px solid var(--clr-border)', borderRadius: 4, padding: '2px 8px', marginBottom: 12, textTransform: 'uppercase' }}>
          DGCA prescribed textbook
        </div>

        <h1 style={{ fontFamily: 'var(--font-outfit),sans-serif', fontSize: 32, fontWeight: 700, color: 'var(--clr-text)', letterSpacing: '-0.5px', lineHeight: 1.2, marginBottom: 8 }}>
          {book.title}
        </h1>
        <div style={{ fontSize: 15, color: 'var(--clr-text-med)', marginBottom: 4 }}>{book.author}</div>
        <div style={{ fontSize: 13, color: 'var(--clr-text-med)', marginBottom: 28 }}>
          {book.publisher}{edition && ` · ${edition} edition`}
        </div>

        <p style={{ fontSize: 16, color: 'var(--clr-text)', lineHeight: 1.7, marginBottom: 36 }}>
          {book.description}
        </p>

        {/* Stats strip */}
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 48 }}>
          {[
            { label: 'Practice questions', value: questionCount.toLocaleString() },
            { label: 'Chapters covered', value: `${chapters.length}` },
            { label: 'Subject', value: book.subjectTitle },
            { label: 'DGCA prescribed', value: book.dgcaPrescribed ? 'Yes' : 'No' },
          ].map(({ label, value }) => (
            <div key={label} style={{ background: 'var(--clr-surf-alt)', border: '1px solid var(--clr-border)', borderRadius: 8, padding: '10px 16px', minWidth: 100 }}>
              <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--clr-primary)', fontFamily: 'var(--font-outfit),sans-serif' }}>{value}</div>
              <div style={{ fontSize: 11, color: 'var(--clr-text-med)', marginTop: 2 }}>{label}</div>
            </div>
          ))}
        </div>

        {book.slug === 'rk-bali-air-regulations' && <BvnNotice style={{ marginBottom: 24 }} />}
        {book.slug === 'rk-bali-air-regulations' && <SampleQuestionsLink slug="air-regulations" from="book-rk-bali" />}
        {book.slug === 'ic-joshi-aviation-meteorology' && <SampleQuestionsLink slug="aviation-meteorology" from="book-ic-joshi" />}

        {/* Chapter breakdown */}
        <section style={{ marginBottom: 48 }}>
          <h2 style={{ fontFamily: 'var(--font-outfit),sans-serif', fontSize: 22, fontWeight: 700, color: 'var(--clr-text)', marginBottom: 20 }}>
            Chapter-by-chapter breakdown
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 0, border: '1px solid var(--clr-border)', borderRadius: 10, overflow: 'hidden' }}>
            {chapters.map((ch, i) => (
              <div
                key={ch.number}
                style={{
                  padding: '16px 20px',
                  borderBottom: i < chapters.length - 1 ? '1px solid var(--clr-border)' : 'none',
                  background: 'var(--clr-surface)',
                }}
              >
                <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--clr-primary)', background: 'var(--clr-pri-light)', borderRadius: 6, padding: '2px 7px', flexShrink: 0, marginTop: 2 }}>
                    Ch {ch.number}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--clr-text)' }}>
                      {(() => {
                        // A chapter page, or a page of its own (RK Bali's Human Performance)
                        const href = chapterPageHref(book.slug, ch.number) ?? chapterOwnPage(ch.id)
                        return href
                          ? <Link href={href} style={{ color: 'var(--clr-primary)', textDecoration: 'underline', textUnderlineOffset: 2 }}>{ch.title}</Link>
                          : ch.title
                      })()}
                    </div>
                  </div>
                  {ch.weight && WEIGHT_STYLE[ch.weight] && (
                    <div style={{ fontSize: 11, fontWeight: 600, borderRadius: 999, padding: '2px 9px', flexShrink: 0, marginTop: 2, ...WEIGHT_STYLE[ch.weight] }}>
                      {ch.weight} weight
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Sample question */}
        <section style={{ marginBottom: 48 }}>
          <h2 style={{ fontFamily: 'var(--font-outfit),sans-serif', fontSize: 22, fontWeight: 700, color: 'var(--clr-text)', marginBottom: 16 }}>
            Sample question
          </h2>
          <div style={{ background: 'var(--clr-surf-alt)', border: '1px solid var(--clr-border)', borderRadius: 12, padding: '20px 20px 16px', fontSize: 13, color: 'var(--clr-text-med)', marginBottom: 4 }}>
            From Chapter {book.sampleQuestion.sourceChapter}: {book.sampleQuestion.sourceChapterTitle}
          </div>
          <div style={{ border: '1px solid var(--clr-border)', borderRadius: 12, padding: '24px', background: 'var(--clr-surface)' }}>
            <p style={{ fontSize: 16, fontWeight: 500, color: 'var(--clr-text)', lineHeight: 1.6, marginBottom: 16 }}>
              {book.sampleQuestion.text}
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 20 }}>
              {book.sampleQuestion.options.map((opt, i) => (
                <div
                  key={i}
                  style={{
                    padding: '10px 14px',
                    borderRadius: 8,
                    fontSize: 14,
                    lineHeight: 1.5,
                    background: i === book.sampleQuestion.correctIndex ? 'var(--clr-correct-bg)' : 'var(--clr-surf-alt)',
                    color: i === book.sampleQuestion.correctIndex ? 'var(--clr-correct)' : 'var(--clr-text)',
                    fontWeight: i === book.sampleQuestion.correctIndex ? 600 : 400,
                    border: `1px solid ${i === book.sampleQuestion.correctIndex ? 'var(--clr-correct)' : 'var(--clr-border)'}`,
                  }}
                >
                  {String.fromCharCode(65 + i)}. {opt}
                </div>
              ))}
            </div>
            <div style={{ background: 'var(--clr-pri-light)', border: '1px solid var(--clr-border)', borderRadius: 8, padding: '14px 16px' }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--clr-primary)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Explanation</div>
              <p style={{ fontSize: 14, lineHeight: 1.7, color: 'var(--clr-text)', margin: 0 }}>{book.sampleQuestion.explanation}</p>
            </div>
          </div>
        </section>

        {/* CTA */}
        <div style={{ background: 'var(--clr-hero)', borderRadius: 14, padding: '28px 24px', marginBottom: 48, textAlign: 'center' }}>
          <div style={{ fontFamily: 'var(--font-outfit),sans-serif', fontSize: 20, fontWeight: 700, color: '#fff', marginBottom: 8 }}>
            Practise all {questionCount.toLocaleString()} questions {bySyllabus(book) ? `on ${book.authorShort}’s chapters` : `from ${book.authorShort}`}
          </div>
          <p style={{ fontSize: 14, color: 'rgba(255,255,255,0.72)', marginBottom: 20 }}>
            Organised by chapter. Each question cites its source. {FREE_TIER_LINE}
          </p>
          <Link
            href="/login"
            data-cta="book_page"
            style={{ display: 'inline-block', background: 'var(--clr-amber)', color: '#fff', fontWeight: 700, fontSize: 15, padding: '12px 28px', borderRadius: 8, textDecoration: 'none', fontFamily: 'var(--font-outfit),sans-serif' }}
          >
            Start practising free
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
                <div style={{ fontSize: 14, lineHeight: 1.7, color: 'var(--clr-text-med)' }}><FaqAnswer text={faq.a} /></div>
              </div>
            ))}
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  )
}
