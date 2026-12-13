import Link from 'next/link'
import { isNiyamInForce } from '@/lib/niyam'

// Points readers of national aviation law at the Bharatiya Vayuyan Niyam guide, then the
// Adhiniyam (2024 Act) guide. Used on
// the Air Regulations subject page, the RK Bali book page, the CPL Books guide, the
// /guides index. (The homepage's single line gave way to the updates bar, components/UpdatesBar.tsx.)
export const BVN_GUIDE_PATH = '/guides/dgca-exam-guides/bharatiya-vayuyan-niyam-2026'
export const BVA_GUIDE_PATH = '/guides/dgca-exam-guides/bharatiya-vayuyan-adhiniyam-2024'

export default function BvnNotice({ variant = 'block', style }: { variant?: 'block' | 'line'; style?: React.CSSProperties }) {
  const inForce = isNiyamInForce()
  const text = (
    <>
      <strong style={{ color: 'var(--clr-text)', fontWeight: 600 }}>{inForce ? 'New rules in force since 1 January 2027:' : 'New rules from 1 January 2027:'}</strong>{' '}
      the Bharatiya Vayuyan Niyam, 2026 {inForce ? 'has replaced' : 'replaces'} the Aircraft Rules, 1937.{' '}
      <Link href={BVN_GUIDE_PATH} data-cta="bvn-notice" style={{ color: 'var(--clr-primary)', fontWeight: 600, textDecoration: 'underline', textUnderlineOffset: 2 }}>
        What it means for pilots and the DGCA exam →
      </Link>
      {' '}
      <Link href={BVA_GUIDE_PATH} data-cta="bvn-notice" style={{ color: 'var(--clr-primary)', fontWeight: 600, textDecoration: 'underline', textUnderlineOffset: 2 }}>
        and the 2024 Act →
      </Link>
    </>
  )
  if (variant === 'line') {
    return <p style={{ fontSize: 14, lineHeight: 1.6, color: 'var(--clr-text-med)', margin: 0, ...style }}>{text}</p>
  }
  return (
    <aside
      aria-label="New aviation rules"
      style={{ fontSize: 14, lineHeight: 1.6, color: 'var(--clr-text-med)', background: 'var(--clr-amber-light)', borderLeft: '3px solid var(--clr-amber)', borderRadius: '0 8px 8px 0', padding: '12px 16px', ...style }}
    >
      {text}
    </aside>
  )
}
