jest.mock('@/lib/db', () => ({ db: {} }))

import { decryptSecret, encryptSecret, isKeyedProvider } from '@/lib/ai/keys'

describe('AI key encryption', () => {
  it('round-trips a key', () => {
    const stored = encryptSecret('sk-ant-example-key-123')
    expect(stored).not.toContain('sk-ant-example-key-123')
    expect(stored.startsWith('v1:')).toBe(true)
    expect(decryptSecret(stored)).toBe('sk-ant-example-key-123')
  })

  it('uses a fresh IV each time', () => {
    expect(encryptSecret('same')).not.toBe(encryptSecret('same'))
  })

  it('returns null for tampered or malformed values', () => {
    const stored = encryptSecret('secret-value')
    const parts = stored.split(':')
    parts[3] = Buffer.from('tampered').toString('base64')
    expect(decryptSecret(parts.join(':'))).toBeNull()
    expect(decryptSecret('not-a-stored-key')).toBeNull()
    expect(decryptSecret('v2:a:b:c')).toBeNull()
  })

  it('returns null when the secret has changed', () => {
    const original = process.env.AI_KEY_SECRET
    process.env.AI_KEY_SECRET = 'first-secret'
    const stored = encryptSecret('secret-value')
    process.env.AI_KEY_SECRET = 'second-secret'
    expect(decryptSecret(stored)).toBeNull()
    process.env.AI_KEY_SECRET = original
  })

  it('only accepts providers that use a key', () => {
    expect(isKeyedProvider('anthropic')).toBe(true)
    expect(isKeyedProvider('openai')).toBe(true)
    expect(isKeyedProvider('ollama')).toBe(false)
    expect(isKeyedProvider(undefined)).toBe(false)
  })
})
