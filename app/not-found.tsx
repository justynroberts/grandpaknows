import Link from 'next/link'

export default function NotFound() {
  return (
    <main className="min-h-screen flex items-center px-6">
      <div className="max-w-md">
        <p className="text-sm text-muted-foreground mb-2">404</p>
        <h1 className="text-2xl font-semibold mb-2">Grandpa can&apos;t find that one.</h1>
        <p className="text-muted-foreground mb-6">
          The page may have been deleted or moved to Trash, or the link may be wrong.
        </p>
        <Link href="/" className="underline font-medium">Back to your pages</Link>
      </div>
    </main>
  )
}
