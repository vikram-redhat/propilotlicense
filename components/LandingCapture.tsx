'use client'
import { useEffect } from 'react'
import { LANDING_COOKIE } from '@/lib/signup-source'

// Remembers the first page of the visit (path only) in a browser-session cookie, so a signup
// can record where it started (lib/signup-source.ts). Set once per visit; never overwritten.
export default function LandingCapture() {
  useEffect(() => {
    try {
      if (document.cookie.split('; ').some(c => c.startsWith(`${LANDING_COOKIE}=`))) return
      const path = window.location.pathname
      if (path.startsWith('/auth/')) return
      document.cookie = `${LANDING_COOKIE}=${encodeURIComponent(path.slice(0, 300))}; path=/; SameSite=Lax${location.protocol === 'https:' ? '; Secure' : ''}`
    } catch { /* cookies blocked */ }
  }, [])
  return null
}
