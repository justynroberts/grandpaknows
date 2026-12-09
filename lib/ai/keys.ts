import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'crypto'
import { and, eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { aiKeys } from '@/lib/db/schema'
import { jwtSecret } from '@/lib/secrets'

/**
 * AI provider keys are kept on the server, encrypted with AES-256-GCM, and
 * are never sent back to the browser. The encryption key is derived from
 * AI_KEY_SECRET, or from JWT_SECRET when that is not set.
 */
export type KeyedProvider = 'anthropic' | 'openai'

export function isKeyedProvider(value: unknown): value is KeyedProvider {
  return value === 'anthropic' || value === 'openai'
}

function encryptionKey(): Buffer {
  const secret = process.env.AI_KEY_SECRET?.trim() || jwtSecret()
  return createHash('sha256').update(`grandpa-knows:ai-keys:${secret}`).digest()
}

export function encryptSecret(plain: string): string {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', encryptionKey(), iv)
  const body = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()])
  return ['v1', iv.toString('base64'), cipher.getAuthTag().toString('base64'), body.toString('base64')].join(':')
}

export function decryptSecret(stored: string): string | null {
  const [version, iv, tag, body] = stored.split(':')
  if (version !== 'v1' || !iv || !tag || !body) return null
  try {
    const decipher = createDecipheriv('aes-256-gcm', encryptionKey(), Buffer.from(iv, 'base64'))
    decipher.setAuthTag(Buffer.from(tag, 'base64'))
    return Buffer.concat([decipher.update(Buffer.from(body, 'base64')), decipher.final()]).toString('utf8')
  } catch {
    // Wrong secret or damaged value: treat as no key rather than failing the request.
    return null
  }
}

export async function getStoredAIKey(userId: string, provider: string): Promise<string | null> {
  if (!isKeyedProvider(provider)) return null
  const row = await db.query.aiKeys.findFirst({
    where: and(eq(aiKeys.userId, userId), eq(aiKeys.provider, provider)),
  })
  return row ? decryptSecret(row.ciphertext) : null
}

export async function setStoredAIKey(userId: string, provider: KeyedProvider, apiKey: string): Promise<void> {
  const id = `${userId}:${provider}`
  const ciphertext = encryptSecret(apiKey)
  await db
    .insert(aiKeys)
    .values({ id, userId, provider, ciphertext, updatedAt: new Date() })
    .onConflictDoUpdate({ target: aiKeys.id, set: { ciphertext, updatedAt: new Date() } })
}

export async function deleteStoredAIKey(userId: string, provider: KeyedProvider): Promise<void> {
  await db.delete(aiKeys).where(and(eq(aiKeys.userId, userId), eq(aiKeys.provider, provider)))
}

/** Which providers have a saved key. Never returns the keys themselves. */
export async function listStoredAIProviders(userId: string): Promise<Record<KeyedProvider, boolean>> {
  const rows = await db.query.aiKeys.findMany({
    where: eq(aiKeys.userId, userId),
    columns: { provider: true },
  })
  const have = new Set(rows.map((r) => r.provider))
  return { anthropic: have.has('anthropic'), openai: have.has('openai') }
}
