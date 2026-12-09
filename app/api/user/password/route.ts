import { NextResponse } from 'next/server'
import { validateRequest, verifyPassword, hashPassword, generateJWTSync, sessionVersion } from '@/lib/auth'
import { checkRateLimit, LOGIN_ACCOUNT_LIMIT } from '@/lib/rate-limit'
import { db } from '@/lib/db'
import { users } from '@/lib/db/schema'
import { eq } from 'drizzle-orm'

// POST /api/user/password — change your own password.
// The current password is required, so a borrowed session cannot lock the
// owner out. Changing it ends every other session; this one gets a new cookie.
export async function POST(request: Request) {
  try {
    const { user } = await validateRequest()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const limit = checkRateLimit(`password:${user.id}`, LOGIN_ACCOUNT_LIMIT)
    if (!limit.allowed) {
      return NextResponse.json(
        { error: 'Too many attempts. Try again in 15 minutes.' },
        { status: 429, headers: { 'Retry-After': Math.ceil(limit.resetIn / 1000).toString() } }
      )
    }

    const body = await request.json().catch(() => null)
    const currentPassword = body?.currentPassword
    const newPassword = body?.newPassword
    if (typeof currentPassword !== 'string' || typeof newPassword !== 'string') {
      return NextResponse.json({ error: 'Current and new password are required' }, { status: 400 })
    }
    if (newPassword.length < 8 || newPassword.length > 200) {
      return NextResponse.json({ error: 'New password must be at least 8 characters' }, { status: 400 })
    }

    const row = await db.query.users.findFirst({ where: eq(users.id, user.id) })
    if (!row?.passwordHash || !(await verifyPassword(currentPassword, row.passwordHash))) {
      return NextResponse.json({ error: 'Current password is not correct' }, { status: 403 })
    }

    const passwordHash = await hashPassword(newPassword)
    await db.update(users).set({ passwordHash, updatedAt: new Date() }).where(eq(users.id, user.id))

    const token = generateJWTSync({ userId: row.id, email: row.email, pv: sessionVersion(passwordHash) })
    const response = NextResponse.json({ success: true })
    response.cookies.set('auth-token', token, {
      httpOnly: true,
      secure: process.env.AUTH_SECURE_COOKIES !== 'false',
      sameSite: 'lax',
      path: '/',
      maxAge: 604800, // 7 days
    })
    return response
  } catch (error) {
    console.error('Failed to change password:', error)
    return NextResponse.json({ error: 'Failed to change password' }, { status: 500 })
  }
}
