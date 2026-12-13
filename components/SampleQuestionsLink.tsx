import Link from 'next/link'
import { sampleSets, sampleSubject, samplePath } from '@/lib/sample-sets'

// "Try 20 free <subject> questions with answers →", linking a sample-question page
// (lib/sample-sets.ts) from a subject, book or guide page. Renders nothing until that
// subject's set is live, so it never links to a 404. Clicks: cta_location "sample-link".
export default async function SampleQuestionsLink({ slug, from, style }: { slug: string; from: string; style?: React.CSSProperties }) {
  const s = sampleSubject(slug)
  if (!s || !(await sampleSets())[slug]?.live) return null
  return (
    <p style={{ margin: '0 0 20px', padding: '12px 16px', background: 'var(--clr-pri-light)', borderRadius: 10, fontSize: 15, ...style }}>
      <Link href={samplePath(slug)} data-cta="sample-link" data-cta-variant={from} style={{ color: 'var(--clr-primary)', fontWeight: 700, textDecoration: 'none' }}>
        Try 20 free {s.lower} questions with answers →
      </Link>
    </p>
  )
}
