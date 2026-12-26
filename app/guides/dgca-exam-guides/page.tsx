import { buildMetadata } from '@/lib/metadata'
import { getSeries } from '@/lib/guides'
import { SeriesHubPage } from '@/components/guides/SeriesHubPage'

export const metadata = buildMetadata({
  title: 'DGCA Exam Guides | ProPilotLicence',
  description:
    'Guides for DGCA CPL and ATPL candidates: exam dates, results, books, the new aviation rules and how to apply.',
  path: '/guides/dgca-exam-guides',
})

export default function DgcaExamGuidesHubPage() {
  return <SeriesHubPage series={getSeries('dgca-exam-guides')!} />
}
