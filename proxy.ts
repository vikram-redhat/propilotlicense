import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { isDeadLicencePath } from '@/lib/licence-routes'
import { INDEXNOW_KEY_PATH } from '@/lib/indexnow'
import { isAdminUser } from '@/lib/roles'
import { NEW_RULES_PATH } from '@/lib/new-rules'

export async function proxy(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (cookiesToSet) => {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  const { data: { user } } = await supabase.auth.getUser()

  const { pathname } = request.nextUrl
  const bypassSecret = process.env.ADMIN_BYPASS_SECRET

  // Handle bypass URL directly in proxy — avoids route handler timing issues
  if (pathname === '/auth/bypass') {
    const secret = request.nextUrl.searchParams.get('secret')
    if (bypassSecret && secret === bypassSecret) {
      const response = NextResponse.redirect(new URL('/admin', request.url))
      response.cookies.set('admin_bypass', bypassSecret, {
        httpOnly: true,
        path: '/',
        sameSite: 'lax',
        maxAge: 60 * 60 * 8,
      })
      return response
    }
    return NextResponse.redirect(new URL('/login', request.url))
  }

  // Auth pages: redirect logged-in users away. Auth handlers (/auth/*): always pass through.
  const isAuthPage = pathname === '/login' || pathname === '/signup' || pathname === '/forgot-password' || pathname === '/verify'
  const isAuthRoute = isAuthPage || pathname.startsWith('/auth/')
  const isApiRoute = pathname.startsWith('/api/')
  const isPublicRoute =
    pathname === '/' ||
    pathname === '/terms' ||
    pathname === '/privacy' ||
    pathname === '/about' ||
    pathname === '/reset-password' ||
    pathname === '/pricing' ||
    pathname === '/dgca-updates' ||
    pathname === '/dgca-pariksha-notice-board' ||
    pathname === '/questions' || pathname.startsWith('/questions/') ||
    pathname === '/api/region' ||
    pathname.startsWith('/checkout') ||
    pathname.startsWith('/subjects') ||
    pathname.startsWith('/books') ||
    pathname.startsWith('/guides') ||
    pathname === '/sitemap.xml' ||
    pathname === '/robots.txt' ||
    pathname === INDEXNOW_KEY_PATH ||
    pathname.startsWith('/downloads/')

  const bypassCookie = request.cookies.get('admin_bypass')?.value
  const hasBypass = !!bypassSecret && bypassCookie === bypassSecret

  if (!user && !isAuthRoute && !isPublicRoute && !isApiRoute && !hasBypass) {
    // A path that can only 404 at /[licence] (e.g. /foo/bar, /cpl/not-a-subject): serve
    // that 404 rather than a login redirect. /__not-found renders the licence layout's 404.
    if (isDeadLicencePath(pathname)) {
      return NextResponse.rewrite(new URL('/__not-found', request.url))
    }
    // The new-rules practice set, the sample-question pages' subject sessions and the chapter
    // pages' "Practise Chapter N" sessions are linked for new students: signup first (its
    // "Log in" link keeps next=).
    const loginUrl = new URL(pathname === NEW_RULES_PATH || pathname.startsWith('/practice/subject/') || pathname.startsWith('/practice/chapter/') ? '/signup' : '/login', request.url)
    // Keep the query string, so a link like /admin/review?ids=… still works after signing in.
    loginUrl.searchParams.set('next', pathname + request.nextUrl.search)
    return NextResponse.redirect(loginUrl)
  }

  if (user && isAuthPage) {
    const next = request.nextUrl.searchParams.get('next')
    return NextResponse.redirect(new URL(next?.startsWith('/') && !next.startsWith('//') ? next : '/', request.url))
  }

  if (pathname.startsWith('/admin')) {
    const isAdmin = isAdminUser(user)
    if (!isAdmin && !hasBypass) {
      return NextResponse.redirect(new URL('/', request.url))
    }
  }

  // Authenticated users without an exam_type or country must complete profile setup
  const isSetupPage = pathname.startsWith('/profile/setup')
  if (user && !isSetupPage && !isAuthRoute && !isPublicRoute && !isApiRoute && !hasBypass) {
    if (!user.user_metadata?.exam_type || !user.user_metadata?.country) {
      // Carry where they were going, so setup can send them on there (e.g. a new account
      // from a guide's quiz goes straight into the new-rules session).
      const setupUrl = new URL('/profile/setup', request.url)
      setupUrl.searchParams.set('next', pathname + request.nextUrl.search)
      return NextResponse.redirect(setupUrl)
    }
  }

  return supabaseResponse
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|svg|ico|webp)$).*)'],
}
