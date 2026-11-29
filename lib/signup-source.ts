import type { SupabaseClient } from '@supabase/supabase-js'

// Where a signup came from, saved on the profile at the first confirmed sign-in
// (app/auth/callback; columns from scripts/migrate_signup_source.sql):
//   signup_landing_page  the first page of the visit (path only), from the LANDING_COOKIE that
//                        components/LandingCapture.tsx sets, or the landing= parameter the
//                        signup form adds to the callback link (for an email confirmation
//                        opened in another browser)
//   signup_next          the destination the signup carried (next=), path and query
//   signup_method        'google' or 'email'
// Written once: only while signup_method is empty. No personal data: paths and a provider.
export const LANDING_COOKIE = 'ppl_landing'

export type SignupSource = { landingPage: string | null; next: string | null; method: string }

// A same-site path, at most 300 characters; anything else is dropped.
export function cleanPath(value: string | null | undefined): string | null {
  if (!value) return null
  let v = value
  try { v = decodeURIComponent(value) } catch { /* keep as is */ }
  return v.startsWith('/') && !v.startsWith('//') ? v.slice(0, 300) : null
}

// The profile row comes from the handle_new_user trigger and can lag an OAuth signup by a
// moment, so retry a few times. Errors (e.g. before the migration has run) are logged only.
export async function recordSignupSource(svc: SupabaseClient, userId: string, src: SignupSource): Promise<void> {
  for (let attempt = 0; attempt < 5; attempt++) {
    const { data, error } = await svc.from('profiles')
      .update({ signup_landing_page: src.landingPage, signup_next: src.next, signup_method: src.method })
      .eq('id', userId).is('signup_method', null).select('id')
    if (error) { console.error('[signup-source] write failed:', error.message); return }
    if (data?.length) return
    const { data: row } = await svc.from('profiles').select('id').eq('id', userId).maybeSingle()
    if (row) return // already recorded
    await new Promise(r => setTimeout(r, 300))
  }
}
