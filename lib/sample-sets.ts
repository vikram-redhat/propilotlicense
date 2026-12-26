import { revalidatePath, revalidateTag, unstable_cache } from 'next/cache'
import { refreshCountPages } from '@/lib/live-counts'
import { createServiceClient } from '@/lib/supabase'
import { HUMAN_PERFORMANCE } from '@/lib/human-performance'

// Public sample-question pages (/questions, /questions/<subject>): a fixed set of real,
// Captain Panel-reviewed questions per subject, stored in sample_set
// (scripts/migrate_sample_set_20261213.sql) so the pages stay stable for Google. A subject
// shows the first SAMPLE_SIZE candidates, by position, that are active and reviewed
// (last_reviewed_at); until SAMPLE_SIZE are, its page is a 404 and /questions says "Coming
// soon". Each page ends in a free 10-question session in that subject (/practice/subject/<slug>).

export const SAMPLE_SIZE = 20
export const QUESTIONS_PATH = '/questions'

export type SampleSubject = {
  slug: string
  name: string            // "Air Regulations"
  lower: string           // "air regulations", for running text
  h1: string
  code: string | null     // subjects.code; null for Human Performance (a chapter of Air Regulations)
  intro: string           // the editor's 2–3 sentences on the paper
  subjectPath: string
}

export const SAMPLE_SUBJECTS: SampleSubject[] = [
  { slug: 'air-regulations', name: 'Air Regulations', lower: 'Air Regulations', h1: 'DGCA Air Regulations Questions with Answers', code: 'REG', subjectPath: '/subjects/air-regulations',
    intro: "Air Regulations covers Indian aviation law (the Bharatiya Vayuyan Adhiniyam and Niyam, and DGCA's CARs) alongside the ICAO Annexes and the Chicago Convention. These 20 questions include the new rules that DGCA papers now test. Try each one before you open the answer." },
  { slug: 'aviation-meteorology', name: 'Meteorology', lower: 'meteorology', h1: 'DGCA Meteorology Questions with Answers', code: 'MET', subjectPath: '/subjects/aviation-meteorology',
    intro: "DGCA Meteorology follows IC Joshi's Aviation Meteorology closely, from the atmosphere and pressure to clouds, thunderstorms and Indian climatology. These 20 questions are spread across the syllabus, each with an explanation and its textbook chapter." },
  { slug: 'air-navigation', name: 'Air Navigation', lower: 'Air Navigation', h1: 'DGCA Air Navigation Questions with Answers', code: 'NAV', subjectPath: '/subjects/air-navigation',
    intro: "Air Navigation is the most calculation-heavy CPL paper: the wind triangle, time, speed and distance, charts, and the navigation computer. These 20 questions cover the methods the exam tests most, each with a worked explanation." },
  { slug: 'technical-general', name: 'Technical General', lower: 'Technical General', h1: 'DGCA Technical General Questions with Answers', code: 'TECH', subjectPath: '/subjects/technical-general',
    intro: "Technical General covers principles of flight, aircraft engines and systems, and aircraft performance. These 20 questions are spread across those areas, each with an explanation of the principle behind the answer." },
  { slug: 'radio-aids-instruments', name: 'Radio Aids and Instruments', lower: 'Radio Aids and Instruments', h1: 'DGCA Radio Aids and Instruments Questions with Answers', code: 'RADIOAIDSINSTRUMENTS', subjectPath: '/subjects/radio-aids-instruments',
    intro: "Radio Aids and Instruments covers the navigation aids (VOR, NDB, DME and ILS) and the flight instruments a pilot relies on. These 20 questions test how they work and where they go wrong, each with an explanation." },
  { slug: 'human-performance', name: 'Human Performance', lower: 'Human Performance', h1: 'DGCA Human Performance Questions with Answers', code: null, subjectPath: HUMAN_PERFORMANCE.subjectPath,
    intro: "Human Performance (human factors) is part of the Air Regulations syllabus: how the body and mind work in flight, from hypoxia and vision to fatigue, stress and decision-making. These 20 questions cover the topics DGCA papers ask about most." },
]
export const sampleSubject = (slug: string) => SAMPLE_SUBJECTS.find(s => s.slug === slug)
export const samplePath = (slug: string) => `${QUESTIONS_PATH}/${slug}`
// Signup first when logged out (proxy.ts), then straight into a 10-question session.
export const samplePracticePath = (slug: string) => `/practice/subject/${slug}`

export type SampleQuestion = {
  position: number        // 1..SAMPLE_SIZE on the page
  text: string
  options: { letter: string; text: string; correct: boolean }[]
  explanation: string
  citation: string        // "RK Bali, Air Regulations, Chapter 8" — never an unverified page number
  reviewedAt: string
}
export type SampleSet = { subject: SampleSubject; questions: SampleQuestion[]; candidates: number; reviewed: number; live: boolean }

type Row = { position: number; question_id: string }
type Q = { id: string; question_text: string; explanation: string | null; source_chapter: string | null; source_page: string | null; citation_verified: boolean | null; last_reviewed_at: string | null; active: boolean; source_book_id: string | null }

// Every subject's set, cached for an hour. A subject whose set can't be read is "not live".
export const sampleSets = unstable_cache(async (): Promise<Record<string, Omit<SampleSet, 'subject'>>> => {
  const db = createServiceClient()
  const { data: rows, error } = await db.from('sample_set').select('subject, position, question_id').order('position')
  if (error) { console.error('[sample-sets]', error.message); return {} }
  const ids = [...new Set((rows ?? []).map(r => r.question_id))]
  if (!ids.length) return {}
  const [{ data: qs, error: qe }, { data: opts, error: oe }] = await Promise.all([
    db.from('questions').select('id, question_text, explanation, source_chapter, source_page, citation_verified, last_reviewed_at, active, source_book_id').in('id', ids),
    db.from('question_options').select('question_id, option_letter, option_text, is_correct').in('question_id', ids),
  ])
  if (qe || oe) { console.error('[sample-sets]', (qe ?? oe)!.message); return {} }
  const bookIds = [...new Set((qs ?? []).map(q => q.source_book_id).filter(Boolean))] as string[]
  const { data: books } = bookIds.length ? await db.from('source_books').select('id, title, author').in('id', bookIds) : { data: [] }
  const byId = new Map((qs as Q[] ?? []).map(q => [q.id, q]))
  const out: Record<string, Omit<SampleSet, 'subject'>> = {}
  for (const s of SAMPLE_SUBJECTS) {
    const mine = ((rows ?? []) as (Row & { subject: string })[]).filter(r => r.subject === s.slug).sort((a, b) => a.position - b.position)
    const ready = mine.map(r => byId.get(r.question_id)).filter((q): q is Q => !!q && q.active && !!q.last_reviewed_at)
    const questions = ready.slice(0, SAMPLE_SIZE).map((q, i) => {
      const options = (opts ?? []).filter(o => o.question_id === q.id).sort((a, b) => a.option_letter.localeCompare(b.option_letter))
        .map(o => ({ letter: o.option_letter, text: o.option_text, correct: !!o.is_correct }))
      const book = (books ?? []).find(b => b.id === q.source_book_id)
      const page = q.citation_verified && q.source_page ? q.source_page : null
      const citation = [book ? `${book.author ? `${book.author}, ` : ''}${book.title}` : null, q.source_chapter, page].filter(Boolean).join(', ')
      return { position: i + 1, text: q.question_text, options, explanation: q.explanation ?? '', citation, reviewedAt: q.last_reviewed_at! }
    }).filter(q => q.options.filter(o => o.correct).length === 1)
    out[s.slug] = { questions, candidates: mine.length, reviewed: ready.length, live: questions.length >= SAMPLE_SIZE }
  }
  return out
}, ['sample-sets'], { revalidate: 3600, tags: ['sample-sets'] })

export async function sampleSet(slug: string): Promise<SampleSet | null> {
  const subject = sampleSubject(slug)
  if (!subject) return null
  const sets = await sampleSets()
  const set = sets[slug] ?? { questions: [], candidates: 0, reviewed: 0, live: false }
  return { subject, ...set }
}

// The weekly line in the DGCA check email, only when something needs attention: a set with
// fewer than 20 reviewed questions (e.g. one was deactivated), as "Sample sets below 20
// reviewed: Meteorology 19/20." All six went live on 16 Dec 2026, so otherwise it's null and
// the email says nothing about sample sets.
export async function sampleSetsStatusLine(): Promise<string | null> {
  const sets = await sampleSets()
  // sampleSets() returns {} when the database can't be read: say so, not "0/20" for every set.
  if (!Object.keys(sets).length) return "Sample sets: couldn't be read this week."
  const short = SAMPLE_SUBJECTS.filter(s => !sets[s.slug]?.live)
  if (!short.length) return null
  return 'Sample sets below 20 reviewed: ' + short.map(s => `${s.name} ${sets[s.slug]?.questions.length ?? 0}/${SAMPLE_SIZE}`).join('; ') + '. Add or review a replacement question so the page stays live.'
}

// After reviews: refresh the sets and every page that shows or links them. Run by the DGCA
// notice check after each run (twice a day), so a subject goes live within a check of its
// 20th review.
export function revalidateSamplePages() {
  revalidateTag('sample-sets', { expire: 0 })
  revalidatePath(QUESTIONS_PATH)
  for (const s of SAMPLE_SUBJECTS) { revalidatePath(samplePath(s.slug)); revalidatePath(s.subjectPath) }
  revalidatePath('/books/rk-bali-air-regulations')
  revalidatePath('/books/ic-joshi-aviation-meteorology')
  revalidatePath('/sitemap.xml')
  // Question counts change with the same reviews and takedowns.
  refreshCountPages()
}
