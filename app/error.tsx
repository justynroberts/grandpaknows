'use client'

import { useEffect } from 'react'

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <main className="min-h-screen flex items-center px-6">
      <div className="max-w-md">
        <h1 className="text-2xl font-semibold mb-2">Something went wrong</h1>
        <p className="text-muted-foreground mb-6">
          Your pages are safe. Anything you were typing is kept in this browser and will be offered back when the page loads.
        </p>
        <div className="flex gap-4">
          <button type="button" onClick={reset} className="underline font-medium">Try again</button>
          <a href="/" className="underline text-muted-foreground">Back to your pages</a>
        </div>
        {error.digest && <p className="mt-6 text-xs text-muted-foreground">Reference: {error.digest}</p>}
      </div>
    </main>
  )
}
