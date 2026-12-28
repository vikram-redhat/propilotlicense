// Questions retired on purpose (for example, the 54 Air Regulations questions taken offline on
// 29 Dec 2026 because they rested on the repealed Aircraft Act, 1934 and Aircraft Rules, 1937)
// carry a question_qa 'fail' row whose reasons start with "repealed law:". The database trigger
// already stops a generated question going live without a pass; this tag also stops the QA
// gate (scripts/qa/gate.ts, /api/admin/questions/[id]/qa) re-passing and reactivating one.
// To bring one back deliberately, rewrite it and delete its question_qa row first.
export const RETIRED_PREFIXES = ['repealed law:']

export function isRetired(reasons: unknown): boolean {
  return Array.isArray(reasons) && reasons.some(r => typeof r === 'string' && RETIRED_PREFIXES.some(p => r.startsWith(p)))
}
