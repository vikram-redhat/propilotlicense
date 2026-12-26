import { NIYAM_IN_FORCE_DATE, niyamSwitch } from '@/lib/niyam'
// Canonical registry for the site's "Guides" content hub — every guide series and
// article lives here. To add a new series: add an entry to GUIDE_SERIES, create
// app/guides/<slug>/page.tsx (a thin wrapper around SeriesHubPage), and add the
// article page.tsx files under app/guides/<slug>/<article-slug>/. Hub pages,
// sitemap, and header nav all derive from this array — nothing else needs editing
// to register a new series.

export type GuidePost = {
  slug: string
  title: string
  metaTitle: string
  metaDescription: string
  publishedAt: string
  updatedAt: string
  excerpt: string
  reviewedBy?: string
  seriesNavLabel?: string // short label for the in-article series-nav; falls back to title
}

export type GuideSeries = {
  slug: string
  // URL segment the articles live under, when it differs from the section's own slug
  // (the A320 Systems articles kept their original /guides/dgca-exam-guides/ URLs).
  articleBase?: string
  navLabel: string
  title: string
  description: string
  // Last change to the section page's own text or to which articles it lists. The
  // sitemap uses the later of this and the newest article's publishedAt.
  updatedAt: string
  posts: GuidePost[]
}

export const GUIDE_SERIES: GuideSeries[] = [
  {
    slug: 'become-a-pilot',
    navLabel: 'Become a Pilot',
    title: 'Become a Pilot in India',
    description:
      'Practical, unsentimental guides for aviation professionals considering the transition to commercial pilot. Honest costs, realistic timelines, and what your existing background gives you — and what it does not.',
    updatedAt: '2026-12-13',
    posts: [
      {
        slug: 'arts-commerce-to-pilot',
        title: 'Can Arts or Commerce Students Become Pilots in India?',
        metaTitle: 'Can Arts or Commerce Students Become Pilots in India? (2027 Rules)',
        get metaDescription() {
          return niyamSwitch(
            'Yes, but a CPL still needs Class 12 Physics and Maths under the new rules from 1 January 2027. What the law says, and the NIOS route step by step.',
            'Yes, but a CPL still needs Class 12 Physics and Maths under the rules in force since 1 January 2027. What the law says, and the NIOS route step by step.')
        },
        publishedAt: '2026-12-13',
        get updatedAt() { return niyamSwitch('2026-12-21', NIYAM_IN_FORCE_DATE) },
        excerpt:
          'Arts and commerce students can become commercial pilots in India, but the CPL still needs Class 12 Physics and Maths. Written from the Bharatiya Vayuyan Niyam, 2026: what the rule says, where the 2025 proposal stands, and the NIOS route.',
        reviewedBy: 'ProPilotLicence Captain Panel',
        seriesNavLabel: 'Arts or commerce to pilot — the Physics and Maths requirement',
      },
      {
        slug: 'cabin-crew-to-pilot',
        title: 'Cabin Crew to Pilot in India — The Complete Transition Guide',
        metaTitle: 'Cabin Crew to Pilot in India — The Complete Transition Guide | ProPilotLicence',
        metaDescription:
          'A practical, unsentimental guide to transitioning from cabin crew to commercial pilot in India. Costs, timeline, medical requirements, age realities, and what nobody tells you before you start.',
        publishedAt: '2026-07-07',
        updatedAt: '2026-12-26',
        excerpt:
          'You already work in aviation. You understand aircraft, operations, and passengers better than most CPL candidates. None of that gives you any credit toward a pilot licence. Here is what the transition actually involves.',
        reviewedBy: 'ProPilotLicence Captain Panel',
        seriesNavLabel: 'Cabin crew to pilot — the complete transition guide',
      },
      {
        slug: 'ame-to-pilot',
        title: 'Aircraft Maintenance Engineer to Pilot in India — The Complete Transition Guide',
        metaTitle: 'AME to Pilot in India — The Complete Transition Guide | ProPilotLicence',
        metaDescription:
          'A practical guide for Aircraft Maintenance Engineers considering the transition to commercial pilot in India. Education eligibility, financial trade-offs, your technical advantage in theory exams, and the age maths you need to do first.',
        publishedAt: '2026-07-07',
        updatedAt: '2026-12-26',
        excerpt:
          'You already understand how aircraft work at a level most CPL candidates will never reach. That knowledge does not exempt you from a single hour of flight training. But it does give you a meaningful head start in ground school.',
        reviewedBy: 'ProPilotLicence Captain Panel',
        seriesNavLabel: 'Aircraft Maintenance Engineer to pilot — the complete transition guide',
      },
      {
        slug: 'aocs-to-pilot',
        title: 'Aviation Operations Staff to Pilot in India — The Complete Transition Guide',
        metaTitle: 'Aviation Operations Staff to Pilot in India — Complete Transition Guide | ProPilotLicence',
        metaDescription:
          'A practical guide for aviation operations staff — ground ops, flight dispatch, load control, crew scheduling — considering the transition to commercial pilot in India. What your ops background gives you, and what it does not.',
        publishedAt: '2026-07-07',
        updatedAt: '2026-12-26',
        excerpt:
          'Ground operations, flight dispatch, load control, crew scheduling — aviation operations staff understand how flights actually happen. That operational context is a genuine asset in pilot training. It does not give you a single credit toward flying hours.',
        reviewedBy: 'ProPilotLicence Captain Panel',
        seriesNavLabel: 'Aviation Operations staff to pilot — the complete transition guide',
      },
      {
        slug: 'cpl-roadmap-india',
        title: 'How to Become a Pilot in India — The Complete CPL Roadmap',
        metaTitle: 'How to Become a Pilot in India — The Complete CPL Roadmap | ProPilotLicence',
        metaDescription:
          'The complete step-by-step guide to becoming a commercial pilot in India. From 12th standard to CPL — eligibility, medicals, SPL, flight training, DGCA theory exams, costs, timelines, and training abroad.',
        publishedAt: '2026-07-09',
        updatedAt: '2026-12-26',
        excerpt:
          'Every year thousands of people in India decide they want to fly commercially, then spend months researching without a clear picture of the path. This is that picture — from eligibility check to CPL in hand, with honest numbers at every stage.',
        reviewedBy: 'ProPilotLicence Captain Panel',
        seriesNavLabel: 'Starting from scratch — the complete CPL roadmap for India',
      },
    ],
  },
  {
    slug: 'dgca-exam-guides',
    navLabel: 'DGCA Exam Guides',
    title: 'DGCA Exam Guides',
    description: 'Guides for DGCA CPL and ATPL candidates: exam dates, results, books, the new aviation rules and how to apply.',
    updatedAt: '2026-12-26',
    posts: [
      {
        slug: 'bharatiya-vayuyan-niyam-2026',
        title: 'Bharatiya Vayuyan Niyam 2026: What Pilots and DGCA Students Need to Know',
        metaTitle: 'Bharatiya Vayuyan Niyam 2026: What Pilots Need to Know',
        get metaDescription() {
          return niyamSwitch(
            'Download the Bharatiya Vayuyan Niyam 2026 PDF and see what changes for pilots from 1 January 2027: CPL rules, licence validity, and free practice questions.',
            'The Bharatiya Vayuyan Niyam 2026 replaced the Aircraft Rules 1937 on 1 January 2027. Key rules, CPL requirements and what it means for the DGCA exam.')
        },
        publishedAt: '2026-11-11',
        get updatedAt() { return niyamSwitch('2026-12-13', NIYAM_IN_FORCE_DATE) },
        get excerpt() {
          return niyamSwitch(
            "India's new aviation rules replace the Aircraft Rules, 1937 from 1 January 2027. Written from the notified text: what changes for pilots, CPL requirements, and what it means for the DGCA Air Regulations exam.",
            "India's new aviation rules replaced the Aircraft Rules, 1937 on 1 January 2027. Written from the notified text: what changes for pilots, CPL requirements, and what it means for the DGCA Air Regulations exam.")
        },
        reviewedBy: 'ProPilotLicence Captain Panel',
      },
      {
        slug: 'bharatiya-vayuyan-adhiniyam-2024',
        title: 'Bharatiya Vayuyan Adhiniyam 2024: The New Aircraft Act Explained for Pilots',
        metaTitle: 'Bharatiya Vayuyan Adhiniyam 2024: Guide for DGCA Students',
        metaDescription:
          'Download the Bharatiya Vayuyan Adhiniyam 2024 PDF and see what the new Aircraft Act means for pilots: key sections, penalties, and free practice questions.',
        publishedAt: '2026-11-11',
        get updatedAt() { return niyamSwitch('2026-11-20', NIYAM_IN_FORCE_DATE) },
        excerpt:
          'The Act that replaced the Aircraft Act, 1934: its 43 sections, the regulators, the powers and penalties DGCA students are examined on, and what changed.',
        reviewedBy: 'ProPilotLicence Captain Panel',
      },
      {
        slug: 'human-performance-limitations-dgca',
        title: 'Human Performance and Limitations (Human Factors) for the DGCA CPL: What to Study and Where',
        metaTitle: 'Human Factors for DGCA CPL: What to Study and Where',
        metaDescription:
          'Human Performance and Limitations for the DGCA CPL: part of the Air Regulations paper. Which book, RK Bali chapter 23 topics, hypoxia, illusions and vision.',
        publishedAt: '2026-11-16',
        updatedAt: '2026-12-13',
        excerpt:
          'Human factors is examined inside the DGCA Air Regulations paper. Which book to use, what RK Bali chapter 23 covers, and the high-yield facts on hypoxia, vision and illusions.',
        reviewedBy: 'ProPilotLicence Captain Panel',
      },
      // Written from DGCA's Flight Crew User Manual and not reviewed by the Captain Panel: no
      // reviewedBy, so the page shows and claims no reviewer.
      {
        slug: 'dgca-computer-number',
        title: "DGCA Computer Number: How to Apply, What to Upload, and What to Do If You're Rejected",
        metaTitle: 'DGCA Computer Number: How to Apply (DigiLocker or Manual)',
        metaDescription:
          'How to get your DGCA Computer Number on Pariksha: the instant DigiLocker route, manual documents, BVC rules, photo size, and what to do if rejected.',
        publishedAt: '2026-12-26',
        updatedAt: '2026-12-26',
        excerpt:
          'How to get your DGCA Computer Number through DigiLocker or manually, which documents to upload, and what to do if DGCA rejects your application.',
      },
      // The exam dates and results guides render from lib/data/dgca-exam-sessions.json and the
      // dgca_results table: their dateModified and sitemap lastmod follow the last notice check
      // (lib/dgca-results.ts getLastChecked), so updatedAt here only needs changing when the
      // editorial text changes.
      {
        slug: 'dgca-exam-dates',
        title: 'DGCA Exam Dates: Next Sessions, Portal Windows, Centres and How to Apply',
        metaTitle: 'DGCA Exam Dates 2026–27: Sessions, Centres and How to Apply',
        metaDescription:
          'Next DGCA pilot exam dates, Pariksha portal windows, regular vs on-demand (OLODE) sessions, exam centres and how to apply. Checked against DGCA twice a day.',
        publishedAt: '2026-11-19',
        updatedAt: '2026-12-26',
        excerpt:
          'When the next DGCA pilot exams are, when the Pariksha portal opens and closes, where the centres are, and regular versus on-demand sessions.',
        reviewedBy: 'ProPilotLicence Captain Panel',
      },
      {
        slug: 'dgca-exam-results',
        title: 'DGCA Exam Results: Latest Sessions, How to Check Yours, and What to Do Next',
        metaTitle: 'DGCA Exam Results: Latest Sessions and How to Check',
        metaDescription:
          "Latest DGCA pilot exam results with links to DGCA's notices, how to check your result on the Pariksha portal, and what to do if you failed a paper.",
        publishedAt: '2026-11-19',
        updatedAt: '2026-11-19',
        excerpt:
          'The latest DGCA pilot exam results, how to check yours on the Pariksha portal, and what to do next if you didn\'t pass.',
        reviewedBy: 'ProPilotLicence Captain Panel',
      },
      {
        slug: 'dgca-cpl-books',
        title: 'Which Books Should I Study for the DGCA CPL Theory Exams? (2026 Guide)',
        metaTitle: 'Which Books to Study for DGCA CPL Exams — Complete 2026 Guide | ProPilotLicence',
        metaDescription:
          'The complete guide to DGCA-prescribed textbooks for CPL theory exams. Which books to buy for Meteorology, Air Regulations, Navigation, Technical General, and Radio Aids.',
        publishedAt: '2026-06-01',
        updatedAt: '2026-11-08',
        excerpt:
          'The DGCA prescribes specific textbooks for each subject. This guide covers the books that actually matter for exam preparation — subject by subject — based on review by active airline captains.',
        reviewedBy: 'ProPilotLicence Captain Panel',
      },
      {
        slug: 'dgca-cpl-meteorology-preparation',
        title: 'How to Prepare for the DGCA CPL Meteorology Exam — Complete Study Guide',
        metaTitle: 'How to Prepare for the DGCA CPL Meteorology Exam — Complete Study Guide | ProPilotLicence',
        metaDescription:
          'A complete guide to preparing for the DGCA CPL Aviation Meteorology paper. Which book to use, which chapters matter most, how to approach Indian climatology, and what to expect on exam day.',
        publishedAt: '2026-06-15',
        updatedAt: '2026-11-08',
        excerpt:
          'The DGCA Meteorology paper catches candidates who studied from international textbooks and skipped Indian climatology. This guide covers exactly what to study, in what order, and where most marks are lost.',
        reviewedBy: 'ProPilotLicence Captain Panel',
      },
    ],
  },
  {
    // A320 Systems Series (lib/a320-series.ts has the in-article nav list). The articles
    // keep their original URLs under /guides/dgca-exam-guides/.
    slug: 'a320-systems',
    articleBase: 'dgca-exam-guides',
    navLabel: 'A320 Systems',
    title: 'A320 Systems',
    description:
      'How the A320 family systems work, for type rating and ATPL candidates — hydraulics, flight controls, autoflight and more, reviewed by the ProPilotLicence captain panel.',
    updatedAt: '2026-11-08',
    posts: [
      {
        slug: 'a320-hydraulic-system',
        title: 'A320 Hydraulic System — Complete Guide: Systems, Services, Failures and Effects',
        metaTitle: 'A320 Hydraulic System: Green, Blue, Yellow, PTU and RAT',
        metaDescription:
          'Every service powered by each system, how the PTU and RAT work, and exactly what is lost in each failure case. Animated diagrams, type rating and ATPL level.',
        publishedAt: '2026-07-16',
        updatedAt: '2026-12-26',
        excerpt:
          'Three independent 3,000 PSI circuits. No single failure removes all hydraulic power — but each failure cascades through flight controls, braking, landing gear, flaps and slats. Exactly what is lost and what remains, system by system.',
        reviewedBy: 'ProPilotLicence Captain Panel',
      },
      {
        slug: 'a320-autoflight-system',
        title: 'A320 Autoflight System — AP, FD, ATHR, FCU and FMA Logic',
        metaTitle: 'A320 Autoflight: FMA, Managed vs Selected, AP and A/THR',
        metaDescription:
          'How the FMGS, FCU and FMA work together. Managed versus selected guidance, AP and A/THR modes, and mode reversions. Diagrams at type rating level.',
        publishedAt: '2026-07-05',
        updatedAt: '2026-12-26',
        excerpt:
          'The A320 autoflight system does not merely fly the aircraft — it communicates its intentions through the FMA on every mode change. Pilots who understand that conversation rarely get surprised.',
        reviewedBy: 'ProPilotLicence Captain Panel',
      },
      {
        slug: 'a320-flight-controls',
        title: 'A320 Flight Controls — Fly-by-Wire, Normal Law, Alternate Law, Direct Law and the Sidestick',
        metaTitle: 'A320 Flight Controls: Normal, Alternate and Direct Law',
        metaDescription:
          'Every Normal law protection listed, what Alternate law keeps and loses with and without protections, and Direct law handling technique. ECAM messages and diagrams.',
        publishedAt: '2026-07-15',
        updatedAt: '2026-11-01',
        excerpt:
          'The A320 does not have a direct mechanical connection between the sidestick and the control surfaces except in Direct Law. The pilot inputs a demand; computers decide how to meet it. What changes between Normal, Alternate and Direct law is the envelope protections the computers provide.',
        reviewedBy: 'ProPilotLicence Captain Panel',
      },
    ],
  },
  {
    // Add a post here AND to A320_PROCEDURES_SERIES in lib/a320-series.ts (the in-article
    // nav) when one publishes.
    slug: 'a320-procedures',
    navLabel: 'A320 Operations and Procedures',
    title: 'A320 Operations and Procedures',
    description:
      'Operating technique for A320 type rating and ATPL candidates — how the aircraft is handled and the crew works, rather than how its systems are built. ECAM, circuits and approaches, reviewed by the ProPilotLicence captain panel.',
    updatedAt: '2026-10-15',
    posts: [
      {
        slug: 'a320-ecam-handling',
        title: 'A320 ECAM Handling Philosophy — Alert Levels, Task Sharing and Actions',
        metaTitle: 'A320 ECAM Handling Philosophy — Alert Levels & Task Sharing | ProPilotLicence',
        metaDescription:
          'The complete A320 ECAM handling guide for type rating and ATPL candidates. Display architecture, alert levels, aural warnings, flight phase inhibition, PF/PM task sharing, STATUS page, and ECAM versus QRH.',
        publishedAt: '2026-10-15',
        updatedAt: '2026-10-15',
        excerpt:
          'ECAM does not fly the aircraft. It tells you what has failed and what to do about it, in a priority order, and it expects the crew to fly first and action second. Understanding the philosophy behind ECAM matters more than memorising any individual procedure.',
        reviewedBy: 'ProPilotLicence Captain Panel',
      },
    ],
  },
]

export function postHref(series: GuideSeries, post: GuidePost): string {
  return `/guides/${series.articleBase ?? series.slug}/${post.slug}`
}

export function getSeries(slug: string): GuideSeries | undefined {
  return GUIDE_SERIES.find(s => s.slug === slug)
}

export function getPost(seriesSlug: string, postSlug: string): GuidePost | undefined {
  return getSeries(seriesSlug)?.posts.find(p => p.slug === postSlug)
}

const SERIES_NAV_UPCOMING: Record<string, { label: string }[]> = {}

export function seriesNavItems(seriesSlug: string, currentSlug: string) {
  const series = getSeries(seriesSlug)
  const items = (series?.posts ?? []).map((post, i) => ({
    label: `${i + 1}. ${post.seriesNavLabel ?? post.title}`,
    href: postHref(series!, post),
    state: (post.slug === currentSlug ? 'current' : 'link') as 'current' | 'link',
  }))
  const upcoming = (SERIES_NAV_UPCOMING[seriesSlug] ?? []).map(u => ({ label: u.label, state: 'upcoming' as const }))
  return [...items, ...upcoming]
}
