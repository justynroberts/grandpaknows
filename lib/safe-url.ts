/**
 * Page content can be written through the API, so URLs stored in blocks are
 * untrusted. These helpers stop `javascript:` and similar schemes reaching an
 * href or src.
 */
const WEB = new Set(['http:', 'https:'])

function parse(url: unknown): URL | null {
  if (typeof url !== 'string' || !url.trim()) return null
  try {
    return new URL(url.trim(), 'http://relative.invalid')
  } catch {
    return null
  }
}

/** http(s) links only. Returns undefined for anything else. */
export function safeLinkUrl(url: unknown): string | undefined {
  const parsed = parse(url)
  if (!parsed || !WEB.has(parsed.protocol) || parsed.hostname === 'relative.invalid') return undefined
  return (url as string).trim()
}

/** http(s), same-origin paths, and data:/blob: for files stored inline. */
export function safeFileUrl(url: unknown): string | undefined {
  const parsed = parse(url)
  if (!parsed) return undefined
  if (WEB.has(parsed.protocol) || parsed.protocol === 'blob:') return (url as string).trim()
  // Inline files are allowed, but never as a scriptable document type.
  if (parsed.protocol === 'data:' && !/^data:(text\/html|image\/svg\+xml|application\/xhtml)/i.test((url as string).trim())) {
    return (url as string).trim()
  }
  return undefined
}
