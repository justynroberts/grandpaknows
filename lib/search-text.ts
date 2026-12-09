/**
 * Pure helpers for search: turning TipTap JSON into plain text and cutting a
 * readable snippet around a match. No database access, so they are easy to test.
 */

/** Attributes that hold user-written text on custom blocks. */
const TEXT_ATTRS = ['code', 'text', 'title', 'caption', 'expression', 'url', 'label', 'content', 'alt']

export function extractText(node: unknown, out: string[] = [], depth = 0): string[] {
  if (!node || typeof node !== 'object' || depth > 60) return out
  const n = node as { type?: string; text?: unknown; attrs?: Record<string, unknown>; content?: unknown }

  if (typeof n.text === 'string') out.push(n.text)

  if (n.attrs && typeof n.attrs === 'object') {
    for (const key of TEXT_ATTRS) {
      const value = n.attrs[key]
      if (typeof value === 'string' && value && !value.startsWith('data:')) out.push(value)
    }
  }

  if (Array.isArray(n.content)) {
    for (const child of n.content) extractText(child, out, depth + 1)
    // Block boundaries become line breaks so words from two blocks do not run together.
    if (n.type && n.type !== 'text') out.push('\n')
  }
  return out
}

export function pageText(content: unknown): string {
  return extractText(content).join(' ').replace(/[ \t]+/g, ' ').replace(/\s*\n\s*/g, '\n').trim()
}

/** Lower-cased search terms. Quotes are dropped; empty input gives no terms. */
export function searchTerms(query: string): string[] {
  return query
    .toLowerCase()
    .split(/\s+/)
    .map((term) => term.replace(/^["']+|["']+$/g, ''))
    .filter(Boolean)
    .slice(0, 8)
}

export function matchesAll(haystack: string, terms: string[]): boolean {
  const lower = haystack.toLowerCase()
  return terms.every((term) => lower.includes(term))
}

/** About 160 characters around the first matching term, on one line. */
export function makeSnippet(text: string, terms: string[], radius = 70): string {
  const flat = text.replace(/\s+/g, ' ').trim()
  if (!flat) return ''
  const lower = flat.toLowerCase()
  let at = -1
  for (const term of terms) {
    const i = lower.indexOf(term)
    if (i !== -1 && (at === -1 || i < at)) at = i
  }
  if (at === -1) return flat.length > radius * 2 ? flat.slice(0, radius * 2).trimEnd() + '…' : flat

  let start = Math.max(0, at - radius)
  let end = Math.min(flat.length, at + radius)
  // Do not cut words in half.
  if (start > 0) {
    const space = flat.indexOf(' ', start)
    if (space !== -1 && space < at) start = space + 1
  }
  if (end < flat.length) {
    const space = flat.lastIndexOf(' ', end)
    if (space > at) end = space
  }
  return (start > 0 ? '…' : '') + flat.slice(start, end) + (end < flat.length ? '…' : '')
}

/** Higher is better. Title matches beat body matches; exact and prefix matches beat partial ones. */
export function scoreMatch(title: string, body: string, terms: string[]): number {
  const t = title.toLowerCase()
  const phrase = terms.join(' ')
  let score = 0
  if (t === phrase) score += 100
  else if (t.startsWith(phrase)) score += 60
  else if (t.includes(phrase)) score += 40
  for (const term of terms) {
    if (t.includes(term)) score += 10
  }
  if (body.toLowerCase().includes(phrase)) score += 5
  return score
}
