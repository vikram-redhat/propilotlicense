import { randomUUID } from 'crypto'
import { notFound, redirect } from 'next/navigation'
import { hubForExamType } from '@/lib/hub'
import { createAuthClient } from '@/lib/supabase-server'
import { bookChapterPractice, subjectQuestionCounts } from '@/lib/live-counts'
import { HUMAN_PERFORMANCE, humanPerformancePracticeHref } from '@/lib/human-performance'
import { sampleSubject, samplePracticePath } from '@/lib/sample-sets'
import StartSubjectSession from './StartSubjectSession'

// The sample-question pages' CTA (lib/sample-sets.ts): straight into a free 10-question session
// in that subject (the free daily session, scope 'combined'). Not a public route: proxy.ts
// sends logged-out visitors to /signup?next=<this path>, and they come back here after signup.
// Human Performance is a chapter of Air Regulations, so it goes to that chapter's practice.
export default async function PracticeSubjectPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const s = sampleSubject(slug)
  if (!s) notFound()
  const authClient = await createAuthClient()
  const { data: { user } } = await authClient.auth.getUser()
  if (!user) redirect(`/signup?next=${encodeURIComponent(samplePracticePath(slug))}`)
  if (!s.code) {
    const chapter = await bookChapterPractice(HUMAN_PERFORMANCE.bookSlug, HUMAN_PERFORMANCE.chapterId)
    redirect(humanPerformancePracticeHref(chapter.number))
  }
  const subject = (await subjectQuestionCounts()).find(x => x.code === s.code)
  if (!subject) notFound()
  const licence = hubForExamType(user.user_metadata?.exam_type as string | undefined).slice(1) // 'cpl' | 'atpl'
  // A key per visit: the starter sends one start request per key.
  return <StartSubjectSession licence={licence} visit={randomUUID()} subjectId={subject.id} subjectCode={s.code} subjectName={s.name} />
}
