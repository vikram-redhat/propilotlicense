import { notFound } from 'next/navigation'
import Link from 'next/link'
import LandingHeader from '@/components/LandingHeader'
import Breadcrumbs from '@/components/Breadcrumbs'
import SiteFooter from '@/components/SiteFooter'
import SampleRevealTracker from '@/components/SampleRevealTracker'
import { buildMetadata } from '@/lib/metadata'
import { bookChapterPracticeOrNull, subjectQuestionCounts } from '@/lib/live-counts'
import { HUMAN_PERFORMANCE } from '@/lib/human-performance'
import {
  QUESTIONS_PATH, SAMPLE_SIZE, SAMPLE_SUBJECTS, sampleSet, samplePath, samplePracticePath, type SampleQuestion, type SampleSubject,
} from '@/lib/sample-sets'
import { chapterPageName, chapterPagesForBook } from '@/lib/chapter-pages'

// Subjects whose textbook has chapter pages (lib/chapter-pages.ts).
const STUDY_BOOK: Record<string, string> = { 'aviation-meteorology': 'ic-joshi-aviation-meteorology' }

// A public sample-question page (lib/sample-sets.ts): 20 reviewed questions, the answer,
// explanation and source of each inside a <details> ("Show answer"), a CTA after question 10
// and at the end into a free 10-question session in the subject (cta_location
// "questions-<slug>", cta_variant "mid" / "end"), Quiz and BreadcrumbList schema. A 404 until
// the subject has 20 reviewed questions. Rebuilt hourly (reviews, live counts).
export const revalidate = 3600

export function generateStaticParams() {
  return SAMPLE_SUBJECTS.map(s => ({ subject: s.slug }))
}

// Questions left to practise beyond the page: the subject's live count (the Human Performance
// chapter's, for Human Performance), less the 20 shown.
async function moreCount(s: SampleSubject): Promise<number | null> {
  try {
    if (!s.code) return ((await bookChapterPracticeOrNull(HUMAN_PERFORMANCE.bookSlug, HUMAN_PERFORMANCE.chapterId))?.questions ?? null)
    const n = (await subjectQuestionCounts()).find(x => x.code === s.code)?.count
    return n ? n - SAMPLE_SIZE : null
  } catch { return null }
}
const fmt = (n: number) => n.toLocaleString('en-IN')

export async function generateMetadata({ params }: { params: Promise<{ subject: string }> }) {
  const { subject } = await params
  const set = await sampleSet(subject)
  if (!set?.live) return {}
  const more = await moreCount(set.subject)
  return buildMetadata({
    title: `DGCA ${set.subject.name} Questions with Answers and Explanations (Free)`,
    description: `${set.questions.length} free DGCA ${set.subject.lower} practice questions with answers, explanations and textbook references, reviewed by airline captains.${more ? ` Practise ${fmt(more)} more free.` : ''}`,
    path: samplePath(subject),
  })
}

function QuestionCard({ q, slug }: { q: SampleQuestion; slug: string }) {
  const correct = q.options.find(o => o.correct)!
  return (
    <li id={`q${q.position}`} style={{ listStyle: 'none', border: '1px solid var(--clr-border)', borderRadius: 12, padding: '16px 16px 12px', marginBottom: 14, background: 'var(--clr-surface)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', fontSize: 12, color: 'var(--clr-text-med)', marginBottom: 6 }}>
        <span style={{ fontWeight: 700 }}>Question {q.position}</span>
        <span style={{ color: 'var(--clr-correct)', fontWeight: 600 }}>✓ Reviewed by the Captain Panel</span>
      </div>
      <p style={{ fontSize: 16, lineHeight: 1.55, color: 'var(--clr-text)', margin: '0 0 10px', fontWeight: 500, overflowWrap: 'anywhere' }}>{q.text}</p>
      <ol style={{ listStyle: 'none', padding: 0, margin: '0 0 10px' }}>
        {q.options.map(o => (
          <li key={o.letter} style={{ display: 'flex', gap: 8, fontSize: 15, lineHeight: 1.5, padding: '6px 10px', border: '1px solid var(--clr-border)', borderRadius: 8, marginBottom: 6, overflowWrap: 'anywhere' }}>
            <strong style={{ color: 'var(--clr-text-med)', whiteSpace: 'nowrap', flexShrink: 0 }}>{o.letter}.</strong><span>{o.text}</span>
          </li>
        ))}
      </ol>
      <details data-sample-subject={slug} data-sample-position={q.position} style={{ fontSize: 15, lineHeight: 1.6 }}>
        <summary style={{ cursor: 'pointer', color: 'var(--clr-primary)', fontWeight: 600, padding: '4px 0' }}>Show answer</summary>
        <div style={{ marginTop: 8, padding: '10px 12px', background: 'var(--clr-surf-alt)', borderRadius: 8 }}>
          <p style={{ margin: '0 0 6px', color: 'var(--clr-correct)', fontWeight: 700 }}>Answer: {correct.letter}. {correct.text}</p>
          {q.explanation && <p style={{ margin: '0 0 6px', color: 'var(--clr-text)', overflowWrap: 'anywhere' }}>{q.explanation}</p>}
          {q.citation && <p style={{ margin: 0, fontSize: 13, color: 'var(--clr-text-med)' }}>Source: {q.citation}</p>}
        </div>
      </details>
    </li>
  )
}

export default async function SampleQuestionsPage({ params }: { params: Promise<{ subject: string }> }) {
  const { subject } = await params
  const set = await sampleSet(subject)
  if (!set?.live) notFound()
  const s = set.subject
  const more = await moreCount(s)
  const moreText = more ? `${fmt(more)} more` : 'more'
  const practice = samplePracticePath(s.slug)
  const cta = `questions-${s.slug}`
  const SITE = 'https://www.propilotlicence.com'
  // "Study by chapter": every published chapter page of the subject's textbook, from the registry.
  const studyBook = STUDY_BOOK[s.slug]
  const chapterPages = studyBook ? [...chapterPagesForBook(studyBook)].sort((a, b) => a.chapterNumber - b.chapterNumber) : []
  // Quiz schema with Google's practice-problem fields that have honest values here. Not set:
  // "comment" on wrong options (there are no per-option explanations).
  const alignment = { '@type': 'AlignmentObject', alignmentType: 'educationalSubject', targetName: `DGCA CPL ${s.name}` }
  const quiz = {
    '@context': 'https://schema.org',
    '@type': 'Quiz',
    name: `DGCA ${s.name} questions with answers`,
    about: { '@type': 'Thing', name: `DGCA CPL ${s.name}` },
    assesses: `DGCA CPL ${s.name}`,
    educationalAlignment: alignment,
    educationalLevel: 'Commercial Pilot Licence (DGCA)',
    learningResourceType: 'Practice problem',
    typicalAgeRange: '16-',
    url: `${SITE}${samplePath(s.slug)}`,
    hasPart: set.questions.map(q => {
      const correct = q.options.find(o => o.correct)!
      const answer = (o: typeof correct) => ({ '@type': 'Answer', position: q.options.indexOf(o), text: o.text, encodingFormat: 'text/plain' })
      return {
        '@type': 'Question',
        name: `${s.name} question ${q.position}`,
        eduQuestionType: 'Multiple choice',
        learningResourceType: 'Practice problem',
        assesses: `DGCA CPL ${s.name}`,
        educationalAlignment: alignment,
        encodingFormat: 'text/plain',
        position: q.position,
        text: q.text,
        acceptedAnswer: { ...answer(correct), ...(q.explanation ? { comment: { '@type': 'Comment', text: q.explanation }, answerExplanation: { '@type': 'Comment', text: q.explanation } } : {}) },
        suggestedAnswer: q.options.filter(o => !o.correct).map(answer),
      }
    }),
  }
  const ctaButton = { display: 'inline-block', background: 'var(--clr-primary)', color: '#fff', fontWeight: 700, fontSize: 15, padding: '11px 20px', borderRadius: 8, textDecoration: 'none' }
  return (
    <div style={{ minHeight: '100vh', background: 'var(--clr-surf-alt)', color: 'var(--clr-text)' }}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(quiz).replace(/</g, '\\u003c') }} />
      <LandingHeader isLoggedIn={false} name={null} />
      <SampleRevealTracker />
      <main style={{ maxWidth: 760, margin: '0 auto', padding: '32px 16px 80px' }}>
        <Breadcrumbs items={[{ name: 'Home', href: '/' }, { name: 'Questions', href: QUESTIONS_PATH }, { name: s.name }]} />
        <h1 style={{ fontFamily: 'var(--font-outfit),sans-serif', fontSize: 30, fontWeight: 700, letterSpacing: '-0.5px', lineHeight: 1.2, margin: '8px 0 12px' }}>{s.h1}</h1>
        <p style={{ fontSize: 16, color: 'var(--clr-text-med)', lineHeight: 1.65, margin: '0 0 8px' }}>{s.intro}</p>
        <p style={{ fontSize: 14, color: 'var(--clr-text-med)', margin: '0 0 22px' }}>
          Every question here is reviewed by our Captain Panel of airline captains. <Link href={s.subjectPath} style={{ color: 'var(--clr-primary)', fontWeight: 600, textDecoration: 'none' }}>About the {s.lower} paper →</Link>
        </p>
        <ol style={{ padding: 0, margin: 0 }}>
          {set.questions.slice(0, 10).map(q => <QuestionCard key={q.position} q={q} slug={s.slug} />)}
        </ol>
        <p style={{ margin: '6px 0 20px', padding: '14px 16px', background: 'var(--clr-pri-light)', borderRadius: 10, fontSize: 15 }}>
          <Link href={practice} data-cta={cta} data-cta-variant="mid" style={{ color: 'var(--clr-primary)', fontWeight: 700, textDecoration: 'none' }}>
            Practise {moreText} {s.lower} questions free →
          </Link>
        </p>
        <ol start={11} style={{ padding: 0, margin: 0 }}>
          {set.questions.slice(10).map(q => <QuestionCard key={q.position} q={q} slug={s.slug} />)}
        </ol>
        <div style={{ marginTop: 24, padding: '24px 20px', background: 'var(--clr-hero, var(--clr-primary))', borderRadius: 14, textAlign: 'center', color: '#fff' }}>
          <h2 style={{ fontFamily: 'var(--font-outfit),sans-serif', fontSize: 21, fontWeight: 700, margin: '0 0 8px', color: '#fff' }}>Practise the rest free</h2>
          <p style={{ fontSize: 15, lineHeight: 1.6, margin: '0 0 16px', color: 'rgba(255,255,255,0.88)' }}>
            {moreText.charAt(0).toUpperCase() + moreText.slice(1)} {s.lower} questions with answers and explanations. Start a free 10-question session now; it takes a minute to sign up.
          </p>
          <Link href={practice} data-cta={cta} data-cta-variant="end" style={{ ...ctaButton, background: 'var(--clr-amber, #f59e0b)' }}>Start practising free →</Link>
        </div>
        {studyBook && chapterPages.length > 0 && (
          <p style={{ fontSize: 14, color: 'var(--clr-text-med)', lineHeight: 1.7, marginTop: 24 }}>
            Study by chapter:{' '}
            {chapterPages.map((p, i) => (
              <span key={p.slug}>
                {i > 0 && ', '}
                <Link href={`/books/${studyBook}/${p.slug}`} style={{ color: 'var(--clr-primary)', fontWeight: 600, textDecoration: 'none' }}>Chapter {p.chapterNumber}, {chapterPageName(p)}</Link>
              </span>
            ))}
          </p>
        )}
        <p style={{ fontSize: 14, color: 'var(--clr-text-med)', marginTop: 24 }}>
          <Link href={QUESTIONS_PATH} style={{ color: 'var(--clr-primary)', fontWeight: 600, textDecoration: 'none' }}>Sample questions for other subjects →</Link>
        </p>
      </main>
      <SiteFooter />
    </div>
  )
}
