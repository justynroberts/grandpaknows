/**
 * Validation for page fields arriving from the browser or the API. Keeps
 * oversized or malformed input out of the database, where it would slow down
 * or break every later read.
 */
export const MAX_TITLE_LENGTH = 300
/** Serialised TipTap JSON. Inline images are stored in content, so this is generous. */
export const MAX_CONTENT_BYTES = 8 * 1024 * 1024
export const MAX_SHORT_FIELD = 2000

export type PageInputError = { status: 400 | 413; error: string }

export function validatePageInput(body: Record<string, unknown>): PageInputError | null {
  const { title, icon, cover, content, properties } = body

  if (title !== undefined && (typeof title !== 'string' || title.length > MAX_TITLE_LENGTH)) {
    return { status: 400, error: `Title must be text of at most ${MAX_TITLE_LENGTH} characters` }
  }
  for (const [name, value] of [['icon', icon], ['cover', cover]] as const) {
    if (value !== undefined && value !== null && (typeof value !== 'string' || value.length > MAX_SHORT_FIELD)) {
      return { status: 400, error: `${name} is not valid` }
    }
  }
  if (properties !== undefined && (properties === null || typeof properties !== 'object' || Array.isArray(properties))) {
    return { status: 400, error: 'properties must be an object' }
  }
  if (content !== undefined && content !== null) {
    if (typeof content !== 'object' || Array.isArray(content) || (content as { type?: unknown }).type !== 'doc') {
      return { status: 400, error: 'content must be a document' }
    }
    if (JSON.stringify(content).length > MAX_CONTENT_BYTES) {
      return { status: 413, error: 'This page is too large to save. Remove some embedded images or files.' }
    }
  }
  return null
}
