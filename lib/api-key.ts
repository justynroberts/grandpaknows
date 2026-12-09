import { NextRequest } from 'next/server'
import { createHash } from 'crypto'
import { db } from '@/lib/db'
import { apiKeys, users } from '@/lib/db/schema'
import { and, eq } from 'drizzle-orm'

/**
 * Validates a `Authorization: Bearer gk_sk_...` header for the v1 API.
 * Keys are stored as SHA-256 hashes. Expired keys and keys that belong to a
 * deactivated account are refused.
 */
export type ApiKeyAuth = {
  userId: string
  /** False for read-only keys. Keys created before scopes existed have full access. */
  canWrite: boolean
}

/** Scopes a key can hold. A key with no scopes recorded predates them and is treated as full access. */
export const API_KEY_SCOPES = ['read', 'write'] as const

export async function validateApiKey(request: NextRequest): Promise<ApiKeyAuth | null> {
  const authHeader = request.headers.get('Authorization')
  if (!authHeader?.startsWith('Bearer ')) {
    return null
  }

  const token = authHeader.slice(7).trim()
  if (token.length < 20 || token.length > 200) {
    return null
  }

  const prefix = token.slice(0, 8)
  const keyHash = createHash('sha256').update(token).digest('hex')

  const apiKey = await db.query.apiKeys.findFirst({
    where: and(eq(apiKeys.prefix, prefix), eq(apiKeys.keyHash, keyHash)),
  })
  if (!apiKey) {
    return null
  }

  if (apiKey.expiresAt && apiKey.expiresAt < new Date()) {
    return null
  }

  const owner = await db.query.users.findFirst({
    where: eq(users.id, apiKey.userId),
    columns: { id: true, isActive: true },
  })
  if (!owner || owner.isActive === false) {
    return null
  }

  await db.update(apiKeys).set({ lastUsedAt: new Date() }).where(eq(apiKeys.id, apiKey.id))

  const scopes = Array.isArray(apiKey.scopes) ? apiKey.scopes : []
  const canWrite = scopes.length === 0 || scopes.includes('write')

  return { userId: apiKey.userId, canWrite }
}

/** The 403 body for a read-only key used on a write endpoint. */
export const READ_ONLY_KEY_ERROR = {
  error: 'Forbidden',
  message: 'This API key is read-only',
}
