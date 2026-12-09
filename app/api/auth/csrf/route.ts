import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { generateCSRFToken } from '@/lib/auth'

export const dynamic = 'force-dynamic'

/** A CSRF token for the auth forms, plus whether sign-up is currently open. */
export async function GET() {
  let registrationOpen = process.env.ALLOW_REGISTRATION === 'true'
  if (!registrationOpen) {
    const anyUser = await db.query.users.findFirst({ columns: { id: true } })
    registrationOpen = !anyUser
  }
  return NextResponse.json({ csrfToken: generateCSRFToken(), registrationOpen })
}
