'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { AuthShell } from '@/components/auth/AuthShell'
import { apiFetch } from '@/lib/api-client'

export default function LoginPage() {
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [csrfToken, setCsrfToken] = useState<string>('')
  const [registrationOpen, setRegistrationOpen] = useState(false)

  useEffect(() => {
    // Fetch CSRF token on mount
    apiFetch('/api/auth/csrf')
      .then(res => res.json())
      .then(data => {
        setCsrfToken(data.csrfToken)
        setRegistrationOpen(data.registrationOpen === true)
      })
      .catch(() => setError('Failed to initialize. Please refresh the page.'))
  }, [])

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    setLoading(true)

    const formData = new FormData(e.currentTarget)
    const email = formData.get('email') as string
    const password = formData.get('password') as string

    try {
      const res = await apiFetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email, password, csrfToken }),
      })

      const data = await res.json()

      if (!res.ok) {
        if (res.status === 429) {
          setError('Too many login attempts. Please try again in 15 minutes.')
        } else {
          setError(data.error || 'Failed to login')
        }
        return
      }

      // Cookie is set by the server (httpOnly)
      // Just navigate - browser handles the cookie automatically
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
        registrationOpen ? (
          <>
            No account yet? <Link href="/register">Create one</Link>
          </>
        ) : (
          'Need an account? Ask whoever runs this instance.'
        )
      }
    >
    <form onSubmit={handleSubmit} className="space-y-4">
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
          autoComplete="current-password"
          required
          placeholder="Enter your password"
        />
      </div>

      {error && (
        <p className="gk-auth-error" role="alert">{error}</p>
      )}

      <Button type="submit" className="w-full" disabled={loading || !csrfToken}>
        {loading ? 'Signing in...' : 'Sign in'}
      </Button>
    </form>
    </AuthShell>
  )
}
