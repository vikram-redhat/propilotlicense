// India's aviation law changed: the Bharatiya Vayuyan Adhiniyam, 2024 replaced the Aircraft Act,
// 1934, and the Bharatiya Vayuyan Niyam, 2026 replaced the Aircraft Rules, 1937 (rule 220).
// The question generator must not write from the repealed law (29 Dec 2026).

// "Aircraft Rules 1920, 1937, 1954 & 2003": hidden from the admin generator and refused by its API.
export const REPEALED_LAW_BOOK_IDS = ['eba44309-1ec5-4de8-b6f2-8790e8d6c8f8']

export const CURRENT_LAW_NOTE =
  "INDIAN AVIATION LAW: India's current law is the Bharatiya Vayuyan Adhiniyam, 2024 (the Act) and the Bharatiya Vayuyan Niyam, 2026 (the rules). " +
  'Never write from, cite or name the Aircraft Act, 1934 or the Aircraft Rules (1920 or 1937) as current law: they are repealed. ' +
  "If a question needs a rule or section number you aren't sure of in the 2024 Act or 2026 Niyam, cite the DGCA CAR or ICAO Annex the fact comes from instead, or leave the question out. " +
  'Older textbooks (for example RK Bali 2018 or Krishnan & Chopra) predate the change: use them for ICAO and procedural material only, not for Indian law.'
