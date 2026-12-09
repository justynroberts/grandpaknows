'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { apiFetch } from '@/lib/api-client'

export function PasswordForm() {
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const data = new FormData(form)
    const currentPassword = data.get('currentPassword') as string
    const newPassword = data.get('newPassword') as string

    if (newPassword !== data.get('confirmPassword')) {
      setMessage({ ok: false, text: 'The new passwords do not match' })
      return
    }

    setSaving(true)
    setMessage(null)
    try {
      const res = await apiFetch('/api/user/password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword }),
      })
      if (res.ok) {
        form.reset()
        setMessage({ ok: true, text: 'Password changed. Other devices have been signed out.' })
      } else {
        const body = await res.json().catch(() => null)
        setMessage({ ok: false, text: body?.error || 'Failed to change password' })
      }
    } catch {
      setMessage({ ok: false, text: 'An error occurred' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <label htmlFor="currentPassword" className="block text-sm font-medium mb-2">Current password</label>
        <Input id="currentPassword" name="currentPassword" type="password" autoComplete="current-password" required />
      </div>

      <div>
        <label htmlFor="newPassword" className="block text-sm font-medium mb-2">New password</label>
        <Input id="newPassword" name="newPassword" type="password" autoComplete="new-password" required minLength={8} maxLength={200} />
        <p className="text-sm text-muted-foreground mt-1">At least 8 characters</p>
      </div>

      <div>
        <label htmlFor="confirmPassword" className="block text-sm font-medium mb-2">Confirm new password</label>
        <Input id="confirmPassword" name="confirmPassword" type="password" autoComplete="new-password" required minLength={8} maxLength={200} />
      </div>

      {message && (
        <p role="status" className={`text-sm ${message.ok ? 'text-green-500' : 'text-destructive'}`}>
          {message.text}
        </p>
      )}

      <Button type="submit" disabled={saving}>
        {saving ? 'Changing...' : 'Change password'}
      </Button>
    </form>
  )
}
