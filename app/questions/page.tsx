import Link from 'next/link'
import LandingHeader from '@/components/LandingHeader'
import Breadcrumbs from '@/components/Breadcrumbs'
import SiteFooter from '@/components/SiteFooter'
import { buildMetadata } from '@/lib/metadata'
import { QUESTIONS_PATH, SAMPLE_SIZE, SAMPLE_SUBJECTS, sampleSets, samplePath } from '@/lib/sample-sets'

// The index of the public sample-question pages (lib/sample-sets.ts): a card per subject,
// linked once its set is live, "Coming soon" until then. Rebuilt hourly.
export const revalidate = 3600

export const metadata = buildMetadata({
  title: 'Free DGCA CPL Sample Questions with Answers',
  description: 'Free DGCA CPL practice questions with answers and explanations for every paper, each reviewed by airline captains on our Captain Panel.',
  path: QUESTIONS_PATH,
})

export default async function QuestionsIndexPage() {
  const sets = await sampleSets()
  return (
    <div style={{ minHeight: '100vh', background: 'var(--clr-surf-alt)', color: 'var(--clr-text)' }}>
      <LandingHeader isLoggedIn={false} name={null} />
      <main style={{ maxWidth: 800, margin: '0 auto', padding: '32px 16px 80px' }}>
        <Breadcrumbs items={[{ name: 'Home', href: '/' }, { name: 'Questions' }]} />
        <h1 style={{ fontFamily: 'var(--font-outfit),sans-serif', fontSize: 30, fontWeight: 700, letterSpacing: '-0.5px', lineHeight: 1.2, margin: '8px 0 12px' }}>
          Free DGCA CPL Sample Questions with Answers
        </h1>
        <p style={{ fontSize: 16, color: 'var(--clr-text-med)', lineHeight: 1.65, margin: '0 0 24px' }}>
          {SAMPLE_SIZE} real questions for each DGCA CPL paper, with answers, explanations and textbook references. Every one is reviewed by our Captain Panel of airline captains.
        </p>
        <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 340px), 1fr))' }}>
          {SAMPLE_SUBJECTS.map(s => {
            const live = sets[s.slug]?.live
            const card = { display: 'block', padding: '16px 18px', borderRadius: 12, border: '1px solid var(--clr-border)', background: 'var(--clr-surface)', textDecoration: 'none', color: 'var(--clr-text)', height: '100%' }
            return (
              <li key={s.slug}>
                {live ? (
                  <Link href={samplePath(s.slug)} data-cta="questions-index" data-cta-variant={s.slug} style={card}>
                    <div style={{ fontSize: 17, fontWeight: 700, marginBottom: 4 }}>{s.name}</div>
                    <div style={{ fontSize: 14, color: 'var(--clr-text-med)' }}>{SAMPLE_SIZE} questions with answers</div>
                    <div style={{ fontSize: 14, color: 'var(--clr-primary)', fontWeight: 600, marginTop: 8 }}>Try them →</div>
                  </Link>
                ) : (
                  <div style={{ ...card, opacity: 0.75 }}>
                    <div style={{ fontSize: 17, fontWeight: 700, marginBottom: 4 }}>{s.name}</div>
                    <div style={{ fontSize: 14, color: 'var(--clr-text-med)' }}>Coming soon</div>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      </main>
      <SiteFooter />
    </div>
  )
}
