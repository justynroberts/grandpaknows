'use client'

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: 'system-ui, sans-serif', padding: '3rem 1.5rem', maxWidth: '28rem' }}>
        <h1 style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>Something went wrong</h1>
        <p style={{ marginBottom: '1.5rem' }}>Your pages are safe. Reload to carry on.</p>
        <button type="button" onClick={reset} style={{ textDecoration: 'underline' }}>Try again</button>
      </body>
    </html>
  )
}
