import { resolveAIEndpoint, AIEndpointError } from '@/lib/ai/endpoint'

describe('resolveAIEndpoint', () => {
  const original = process.env.AI_ALLOWED_ENDPOINTS
  afterEach(() => {
    process.env.AI_ALLOWED_ENDPOINTS = original
  })

  it('uses the provider default when no endpoint is given', () => {
    expect(resolveAIEndpoint('anthropic', '')).toBe('https://api.anthropic.com')
    expect(resolveAIEndpoint('openai', undefined)).toBe('https://api.openai.com')
    expect(resolveAIEndpoint('ollama', null)).toBe('http://localhost:11434')
  })

  it('refuses internal and arbitrary hosts', () => {
    for (const url of [
      'http://169.254.169.254/latest/meta-data',
      'http://localhost:3847',
      'http://10.0.0.5:8080',
      'https://evil.example',
      'https://api.anthropic.com.evil.example',
    ]) {
      expect(() => resolveAIEndpoint('anthropic', url)).toThrow(AIEndpointError)
    }
  })

  it('refuses non-http schemes and embedded credentials', () => {
    expect(() => resolveAIEndpoint('ollama', 'file:///etc/passwd')).toThrow(AIEndpointError)
    expect(() => resolveAIEndpoint('openai', 'https://user:pass@api.openai.com')).toThrow(AIEndpointError)
    expect(() => resolveAIEndpoint('openai', 'not a url')).toThrow(AIEndpointError)
  })

  it('allows origins listed in AI_ALLOWED_ENDPOINTS', () => {
    process.env.AI_ALLOWED_ENDPOINTS = 'http://ollama:11434, https://llm.internal.example'
    expect(resolveAIEndpoint('ollama', 'http://ollama:11434/')).toBe('http://ollama:11434')
    expect(resolveAIEndpoint('openai', 'https://llm.internal.example/proxy/')).toBe('https://llm.internal.example/proxy')
  })
})
