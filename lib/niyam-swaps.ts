import type { Swap } from '@/lib/niyam'

// Every future-tense sentence about the Bharatiya Vayuyan Niyam, 2026, and what it becomes once
// it's in force (00:00 IST, 1 January 2027; lib/niyam.ts). Each list is applied to its page's
// own text by applyInForce(); the editorial source files stay as written. Text that switches
// in other places: components/BvnNotice.tsx, components/LandingHeader.tsx (menu label),
// lib/guides.ts (dates, descriptions), lib/dgca-updates.ts (timeline titles).

export const NIYAM_GUIDE_SWAPS: readonly Swap[] = [
  ['was notified on 26 October 2026 and comes into force on 1 January 2027, under the',
    'was notified on 26 October 2026 and came into force on 1 January 2027, under the'],
  ['<td><strong>In force from</strong></td><td class="mono">1 January 2027 (rule 1)</td>',
    '<td><strong>In force since</strong></td><td class="mono">1 January 2027 (rule 1)</td>'],
  ['<strong>Until 31 December 2026, the Aircraft Rules, 1937 are still the law.</strong> The new rules take effect on 1 January 2027. For the exam, though, see below: DGCA papers are already moving to the new framework.',
    '<strong>The Bharatiya Vayuyan Niyam has been in force since 1 January 2027.</strong> The Aircraft Rules, 1937 are repealed (rule 220). Licences granted under the old rules remain valid, so far as they are consistent with the Act.'],
  ['Bharatiya Vayuyan Niyam, 2026, in force from 1 January 2027</td>',
    'Bharatiya Vayuyan Niyam, 2026, in force since 1 January 2027</td>'],
  ["DGCA papers are starting to reflect the 2024 Act and 2026 Rules now, ahead of 1 January 2027. If you're sitting Air Regulations from here on,",
    "DGCA papers are moving to the 2024 Act and 2026 Rules, now in force. If you're sitting Air Regulations,"],
  ["A pilot licensed before 1 January 2027 doesn't lose the licence when the new rules start.",
    "A pilot licensed before 1 January 2027 didn't lose the licence when the new rules started."],
  ['They replace the Aircraft Rules, 1937 and cover',
    'They replaced the Aircraft Rules, 1937 on 1 January 2027 and cover'],
  ['<p class="faq-q">When does the Bharatiya Vayuyan Niyam come into force?</p>',
    '<p class="faq-q">When did the Bharatiya Vayuyan Niyam come into force?</p>'],
  ['<p>On 1 January 2027. It was notified as G.S.R. 957(E), dated 26 October 2026. Until then, the Aircraft Rules, 1937 remain in force.</p>',
    '<p>It came into force on 1 January 2027, replacing the Aircraft Rules, 1937.</p>'],
  ['which replaces the Aircraft Rules, 1937 from 1 January 2027.</p>',
    'which replaced the Aircraft Rules, 1937 on 1 January 2027.</p>'],
]

export const ADHINIYAM_GUIDE_SWAPS: readonly Swap[] = [
  ['</a> replaces them on 1 January 2027</td>',
    '</a> replaced them on 1 January 2027</td>'],
  ['which replaces the Aircraft Rules, 1937 from 1 January 2027.',
    'which replaced the Aircraft Rules, 1937 on 1 January 2027.'],
]

export const ARTS_GUIDE_SWAPS: readonly Swap[] = [
  ["India's new aviation rules, in force from 1 January 2027, keep that requirement.",
    "India's new aviation rules, in force since 1 January 2027, keep that requirement."],
  ['<p>From 1 January 2027, pilot licences in India are governed by the',
    '<p>Since 1 January 2027, pilot licences in India have been governed by the'],
  ['</a>, which replaces the Aircraft Rules, 1937. Rule 77',
    '</a>, which replaced the Aircraft Rules, 1937. Rule 77'],
  ['They come into force on 1 January 2027.</p>',
    'They came into force on 1 January 2027.</p>'],
  ['<td>The new rules come into force</td>',
    '<td>The new rules came into force</td>'],
  ['The Bharatiya Vayuyan Niyam, 2026 keeps this requirement from 1 January 2027.</p>',
    'The Bharatiya Vayuyan Niyam, 2026, in force since 1 January 2027, keeps this requirement.</p>'],
  ['(G.S.R. 957(E), 26 October 2026), in force from 1 January 2027. It is not legal advice.',
    '(G.S.R. 957(E), 26 October 2026), in force since 1 January 2027. It is not legal advice.'],
]

// RK Bali book page FAQs (lib/books.ts), visible text and schema.
export const RK_BALI_FAQ_SWAPS: readonly Swap[] = [
  ['which replace the Aircraft Act, 1934 and the Aircraft Rules, 1937.',
    'which replaced the Aircraft Act, 1934 and the Aircraft Rules, 1937.'],
  ['replaces the Aircraft Rules, 1937 from 1 January 2027.',
    'replaced the Aircraft Rules, 1937 on 1 January 2027.'],
]
