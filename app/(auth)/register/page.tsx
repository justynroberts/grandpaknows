'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { AuthShell } from '@/components/auth/AuthShell'
import { apiFetch } from '@/lib/api-client'

export default function RegisterPage() {
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [csrfToken, setCsrfToken] = useState<string>('')

  useEffect(() => {
    // Fetch CSRF token on mount
    apiFetch('/api/auth/csrf')
      .then(res => res.json())
      .then(data => setCsrfToken(data.csrfToken))
      .catch(() => setError('Failed to initialize. Please refresh the page.'))
  }, [])

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    setLoading(true)

    const formData = new FormData(e.currentTarget)
    const name = formData.get('name') as string
    const email = formData.get('email') as string
    const password = formData.get('password') as string

    try {
      const res = await apiFetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ name, email, password, csrfToken }),
      })

      const data = await res.json()

      if (!res.ok) {
        if (res.status === 429) {
          setError('Too many registration attempts. Please try again later.')
        } else {
          setError(data.error || 'Failed to register')
        }
        return
      }

      // Cookie is set by the server (httpOnly)
      router.push('/')
      router.refresh()
    } catch {
      setError('An error occurred')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell
      footer={
        <>
          Already have an account? <Link href="/login">Sign in</Link>
        </>
      }
    >
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor="name">
          Name
        </label>
        <Input
          id="name"
          name="name"
          type="text"
          required
          placeholder="Your name"
        />
      </div>

      <div>
        <label htmlFor="email">
          Email
        </label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          placeholder="you@example.com"
        />
      </div>

      <div>
        <label htmlFor="password">
          Password
        </label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          placeholder="At least 8 characters"
        />
      </div>

      {error && (
        <p className="gk-auth-error" role="alert">{error}</p>
      )}

      <Button type="submit" className="w-full" disabled={loading || !csrfToken}>
        {loading ? 'Creating account...' : 'Create account'}
      </Button>
    </form>
    </AuthShell>
  )
}
