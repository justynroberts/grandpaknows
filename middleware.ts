import { NextRequest, NextResponse } from 'next/server'

/**
 * Cross-site request protection for the cookie-authenticated API.
 *
 * Any request that changes state must come from this site: its Origin (or,
 * failing that, Referer) host has to match the host the browser asked for.
 * The v1 API is exempt because it authenticates with a Bearer key, which a
 * browser never attaches on its own.
 */
const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS'])

function requestHost(request: NextRequest): string | null {
  // Behind a reverse proxy the public host arrives in X-Forwarded-Host.
  const forwarded = request.headers.get('x-forwarded-host')?.split(',')[0]?.trim()
  return (forwarded || request.headers.get('host') || '').toLowerCase() || null
}

function sourceHost(request: NextRequest): string | null {
  const source = request.headers.get('origin') || request.headers.get('referer')
  if (!source || source === 'null') return null
  try {
    return new URL(source).host.toLowerCase()
  } catch {
    return null
  }
}

export function middleware(request: NextRequest) {
  if (SAFE_METHODS.has(request.method)) {
    return NextResponse.next()
  }

  const path = request.nextUrl.pathname
  if (path.startsWith('/api/v1/')) {
    return NextResponse.next()
  }

  const source = sourceHost(request)
  const host = requestHost(request)
  if (!source || !host || source !== host) {
    return NextResponse.json({ error: 'Cross-site request refused' }, { status: 403 })
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/api/:path*'],
}
