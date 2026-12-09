/**
 * Decides which upstream URL an AI request may be sent to.
 *
 * The AI routes fetch from the server, so an unrestricted `endpoint` field
 * would let any signed-in user make this server call arbitrary internal
 * addresses. Only the providers' own hosts, a local Ollama on its default
 * port, and origins listed in AI_ALLOWED_ENDPOINTS (comma separated) pass.
 */
export type AIProviderName = 'anthropic' | 'openai' | 'ollama'

const DEFAULTS: Record<AIProviderName, string> = {
  anthropic: 'https://api.anthropic.com',
  openai: 'https://api.openai.com',
  ollama: 'http://localhost:11434',
}

const BUILT_IN = new Set([
  'https://api.anthropic.com',
  'https://api.openai.com',
  'http://localhost:11434',
  'http://127.0.0.1:11434',
])

export class AIEndpointError extends Error {}

function extraOrigins(): Set<string> {
  const out = new Set<string>()
  for (const raw of (process.env.AI_ALLOWED_ENDPOINTS || '').split(',')) {
    const value = raw.trim()
    if (!value) continue
    try {
      out.add(new URL(value).origin)
    } catch {
      // Ignore entries that are not URLs.
    }
  }
  return out
}

export function resolveAIEndpoint(provider: AIProviderName, endpoint?: string | null): string {
  const requested = (endpoint || '').trim() || DEFAULTS[provider]
  if (!requested) {
    throw new AIEndpointError('Unknown AI provider')
  }

  let url: URL
  try {
    url = new URL(requested)
  } catch {
    throw new AIEndpointError('AI endpoint is not a valid URL')
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    throw new AIEndpointError('AI endpoint must use http or https')
  }
  if (url.username || url.password) {
    throw new AIEndpointError('AI endpoint must not contain credentials')
  }

  if (!BUILT_IN.has(url.origin) && !extraOrigins().has(url.origin)) {
    throw new AIEndpointError(
      'This AI endpoint is not allowed. Ask the server admin to add it to AI_ALLOWED_ENDPOINTS.'
    )
  }

  // Origin plus any path prefix, without a trailing slash, query or fragment.
  return url.origin + url.pathname.replace(/\/+$/, '')
}
