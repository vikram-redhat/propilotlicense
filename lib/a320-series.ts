// Single source of truth for the A320 article series' in-article nav: the shared
// <A320SeriesNav> renders every article's series list from these lists, numbered by position.
//
// Published articles only (unpublished "upcoming" entries were removed on 26 Dec 2026). To
// publish a new article in a series: add it here, in reading order, AND as a post in
// lib/guides.ts (which the series hub pages list).
export type A320SeriesItem = { label: string; slug: string }

export type A320Series = {
  label: string        // heading shown in the in-article nav
  guideSeries: string  // guide-series URL segment the articles live under (lib/guides.ts)
  items: A320SeriesItem[]
}

// Systems series — its own guide section (a320-systems, /guides/a320-systems); the
// articles keep their original URLs under /guides/dgca-exam-guides/.
export const A320_SYSTEMS_SERIES: A320Series = {
  label: 'A320 Systems Series',
  guideSeries: 'dgca-exam-guides',
  items: [
    { label: 'Hydraulic System — complete guide', slug: 'a320-hydraulic-system' },
    { label: 'Autoflight System — AP, FD, ATHR, FCU and FMA logic', slug: 'a320-autoflight-system' },
    { label: 'Flight Controls — Normal law, Alternate law and Direct law', slug: 'a320-flight-controls' },
  ],
}

// Operations and procedures series — its own guide series (a320-procedures).
export const A320_PROCEDURES_SERIES: A320Series = {
  label: 'A320 Operations and Procedures Series',
  guideSeries: 'a320-procedures',
  items: [
    { label: 'ECAM handling philosophy', slug: 'a320-ecam-handling' },
  ],
}

// "Practise A320 questions" buttons: logged-in visitors go straight to /atpl; logged-out ones
// sign up first and come back there, like the other guides' practice buttons.
export const A320_PRACTICE_PATH = '/atpl'
export const a320PracticeHref = (isLoggedIn: boolean) => isLoggedIn ? A320_PRACTICE_PATH : `/signup?next=${encodeURIComponent(A320_PRACTICE_PATH)}`
