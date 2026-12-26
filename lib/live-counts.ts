import { revalidatePath, revalidateTag, unstable_cache } from 'next/cache'
import { getBookBySlug } from '@/lib/books'
import { countChapterQuestions } from '@/lib/chapter-question-counts'
import { createServiceClient } from '@/lib/supabase'
import { SUBJECTS } from '@/lib/subjects'
import { isSyllabusBook, SYLLABUS_BOOK_IDS } from '@/lib/syllabus'
import { NEW_RULES_BOOK_ID, NEW_RULES_REF_PREFIX } from '@/lib/new-rules'
import { withActiveQuestions } from '@/lib/active-books'

// Every count cache carries this tag, so refreshCountPages() can update them on demand
// (after a bulk change to the question bank) instead of waiting for the hourly refresh.
export const COUNTS_TAG = 'live-counts'
export function refreshCountPages() {
  revalidateTag(COUNTS_TAG, { expire: 0 })
  revalidatePath('/')
  revalidatePath('/subjects')
  revalidatePath('/[licence]', 'page')
  revalidatePath('/books/[book]', 'page')
  revalidatePath('/books/[book]/[chapter]', 'page')
  revalidatePath('/questions', 'page')
  revalidatePath('/questions/[subject]', 'page')
}

// Live question counts for page copy, so no page carries a hand-typed total.
//
// Cached for an hour. unstable_cache serves the last good value when a refresh fails, so
// a database outage keeps showing the previous numbers. It only throws when there is no
// cached value at all (first request after a deploy) and the database fails: ISR pages
// then keep their last good render; per-request pages use the *OrFallback helpers.

export type SubjectCount = { id: string; code: string | null; name: string; icon_name: string | null; sort_order: number; count: number }

// Active questions per active subject — the homepage's rule. Also carries what the public
// subject list needs (lib/public-subjects.ts): id for practice links, name and icon.
export const subjectQuestionCounts = unstable_cache(async (): Promise<SubjectCount[]> => {
  const supabase = createServiceClient()
  const { data: subjects, error } = await supabase.from('subjects').select('id, code, name, icon_name, sort_order').eq('active', true).order('sort_order')
  if (error) throw new Error(`Subject counts: ${error.message}`)
  const counts = await Promise.all(subjects.map(s =>
    supabase.from('questions').select('id', { count: 'exact', head: true }).eq('active', true).eq('subject_id', s.id)))
  return subjects.map((s, i) => {
    if (counts[i].error) throw new Error(`Subject counts: ${counts[i].error!.message}`)
    return { ...s, count: counts[i].count ?? 0 }
  })
}, ['subject-question-counts', '2026-12-26'], { revalidate: 3600, tags: [COUNTS_TAG] })

// Source books with active questions (lib/active-books.ts): the practice picker's book list
// (through /api/books/active), the licence hub's per-subject "N books" and the homepage's
// source-book count.
export const activeBooks = unstable_cache(async (): Promise<{ id: string; subject_id: string }[]> => {
  const supabase = createServiceClient()
  const { data: books, error } = await supabase.from('source_books').select('id, subject_id')
  if (error) throw new Error(`Active books: ${error.message}`)
  return withActiveQuestions(supabase, books)
}, ['active-books', '2026-12-26', ...SYLLABUS_BOOK_IDS], { revalidate: 3600, tags: [COUNTS_TAG] })

export async function activeBookCounts(): Promise<Record<string, number>> {
  const counts: Record<string, number> = {}
  for (const b of await activeBooks()) counts[b.subject_id] = (counts[b.subject_id] ?? 0) + 1
  return counts
}

// What a book's whole-book practice draws. A syllabus book (IC Joshi, RK Bali): every question on
// its syllabus chapters, from any source book (the sum the practice picker shows every
// student). Any other book: the active questions that cite it.
export const bookQuestionTotal = unstable_cache(async (slug: string): Promise<number> => {
  const book = getBookBySlug(slug)
  if (!book) throw new Error(`Unknown book ${slug}`)
  const bookId = book.sourceBookId
  const supabase = createServiceClient()
  if (isSyllabusBook(bookId)) {
    const [bookRes, chaptersRes] = await Promise.all([
      supabase.from('source_books').select('subject_id').eq('id', bookId).single(),
      supabase.from('chapters').select('id').eq('book_id', bookId),
    ])
    if (bookRes.error) throw new Error(`Question count for ${slug}: ${bookRes.error.message}`)
    if (chaptersRes.error) throw new Error(`Question count for ${slug}: ${chaptersRes.error.message}`)
    const counts = await countChapterQuestions(supabase, {
      subjectId: bookRes.data.subject_id, bookId, chapterIds: chaptersRes.data.map(c => c.id),
    })
    return Object.values(counts).reduce((a, b) => a + b, 0)
  }
  const { count, error } = await supabase.from('questions').select('id', { count: 'exact', head: true })
    .eq('active', true).eq('source_book_id', bookId)
  if (error) throw new Error(`Question count for ${slug}: ${error.message}`)
  return count ?? 0
}, ['book-question-total', '2026-12-26', ...SYLLABUS_BOOK_IDS], { revalidate: 3600, tags: [COUNTS_TAG] })

// One chapter of a book, found by its chapter record (numbers can change when a book's
// chapters are corrected): its current number, for the practice link and page text, and
// what chapter practice draws for it, as the practice picker counts it for an Indian
// student (the same rule as bookQuestionTotal).
export const bookChapterPractice = unstable_cache(async (slug: string, chapterId: string): Promise<{ number: number; questions: number }> => {
  const book = getBookBySlug(slug)
  if (!book) throw new Error(`Unknown book ${slug}`)
  const bookId = book.sourceBookId
  const supabase = createServiceClient()
  const [bookRes, chapterRes] = await Promise.all([
    supabase.from('source_books').select('subject_id').eq('id', bookId).single(),
    supabase.from('chapters').select('id, chapter_number').eq('book_id', bookId).eq('id', chapterId).single(),
  ])
  if (bookRes.error) throw new Error(`Chapter ${chapterId} of ${slug}: ${bookRes.error.message}`)
  if (chapterRes.error) throw new Error(`Chapter ${chapterId} of ${slug}: ${chapterRes.error.message}`)
  const counts = await countChapterQuestions(supabase, {
    subjectId: bookRes.data.subject_id, bookId, chapterIds: [chapterId],
  })
  return { number: chapterRes.data.chapter_number, questions: counts[chapterId] ?? 0 }
  // The key's date part drops entries cached under the old key on deploy (changed 2026-11-16 for
  // RK Bali's renumbering, 2026-12-26 when the counts got their tag); change it again to do the same.
}, ['book-chapter-practice', '2026-12-26', ...SYLLABUS_BOOK_IDS], { revalidate: 3600, tags: [COUNTS_TAG] })

// The five CPL theory subjects (lib/subjects.ts). subjects.licence_types can't be used:
// every subject, A320 included, is tagged CPL and ATPL.
const CPL_CODES: ReadonlySet<string> = new Set(SUBJECTS.map(s => s.code))

export async function questionTotals() {
  const subjects = await subjectQuestionCounts()
  const sum = (rows: SubjectCount[]) => rows.reduce((a, s) => a + s.count, 0)
  return {
    all: sum(subjects),
    cpl: sum(subjects.filter(s => s.code != null && CPL_CODES.has(s.code))),
    a320: sum(subjects.filter(s => s.code === 'A320FAMILY')),
    bySubject: Object.fromEntries(subjects.filter(s => s.code).map(s => [s.code!, s.count])) as Record<string, number>,
  }
}

// "14,000+": rounded down to the thousand, for headline claims.
export function roundedTotal(n: number): string {
  return `${(Math.floor(n / 1000) * 1000).toLocaleString('en-US')}+`
}

// Snapshot (2026-12-26, after the question audit) used only when there is no cached value and
// the database is down, so a per-request page still renders instead of erroring.
const SNAPSHOT = { all: 13614, cpl: 12204, a320: 1410 }

export async function questionTotalsOrFallback() {
  try {
    return await questionTotals()
  } catch (e) {
    console.error(e)
    return { ...SNAPSHOT, bySubject: {} as Record<string, number> }
  }
}

export async function bookQuestionTotalOrNull(slug: string): Promise<number | null> {
  try {
    return await bookQuestionTotal(slug)
  } catch (e) {
    console.error(e)
    return null
  }
}

export async function bookChapterPracticeOrNull(slug: string, chapterId: string): Promise<{ number: number; questions: number } | null> {
  try {
    return await bookChapterPractice(slug, chapterId)
  } catch (e) {
    console.error(e)
    return null
  }
}

// The "New rules 2026" practice set (lib/new-rules.ts): active BVN26 questions.
export const newRulesQuestionCount = unstable_cache(async (): Promise<number> => {
  const { count, error } = await createServiceClient().from('questions').select('id', { count: 'exact', head: true })
    .eq('active', true).eq('source_book_id', NEW_RULES_BOOK_ID).like('external_ref', `${NEW_RULES_REF_PREFIX}%`)
  if (error) throw new Error(`New rules question count: ${error.message}`)
  return count ?? 0
}, ['new-rules-question-count', '2026-12-26'], { revalidate: 3600, tags: [COUNTS_TAG] })
