// Set NEXT_PUBLIC_BASE_PATH at build time to serve under a sub-path behind a
// reverse proxy (for example "/notes"). Leave it unset to serve from the root.
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || ''

// Sent on every response. The policy deliberately stops short of restricting
// script sources: the editor's code blocks and Pyodide need inline and eval.
// It does block framing, plugin content, <base> hijacking and form posts to
// other sites.
const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
  { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' },
  {
    key: 'Content-Security-Policy',
    value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'",
  },
]

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  basePath,
  poweredByHeader: false,
  serverExternalPackages: ['better-sqlite3'],
  // App Router does not expose basePath to client code, so pass it through.
  env: {
    NEXT_PUBLIC_BASE_PATH: basePath,
  },
  async headers() {
    return [
      { source: '/:path*', headers: securityHeaders },
      // API responses carry user data and must never be cached by a proxy.
      { source: '/api/:path*', headers: [{ key: 'Cache-Control', value: 'no-store' }] },
    ]
  },
}

module.exports = nextConfig
