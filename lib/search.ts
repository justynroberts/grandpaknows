import { and, eq, inArray, isNull, or, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { pages, pageTags, tags } from '@/lib/db/schema'
import { makeSnippet, matchesAll, pageText, scoreMatch, searchTerms } from '@/lib/search-text'

export interface SearchResult {
  id: string
  title: string
  icon: string | null
  workspaceId: string
  /** Ancestor page ids, outermost first. */
  path: string[]
  /** Titles of the ancestor pages, outermost first. */
  breadcrumb: string[]
  snippet: string
  matchedIn: 'title' | 'content'
  score: number
  tags: { id: string; name: string; color: string }[]
  updatedAt: string
}

const CANDIDATE_LIMIT = 400

function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (c) => `\\${c}`)
}

/**
 * Searches one user's pages by title and body text.
 *
 * SQLite narrows the candidates with LIKE over the title and the stored JSON;
 * each candidate's JSON is then reduced to plain text and checked again, so a
 * query never matches block names or attribute keys. There is no separate
 * index to build or keep in step with the pages.
 */
export async function searchPages(
  userId: string,
  query: string,
  options: { workspaceId?: string | null; tagIds?: string[]; limit?: number } = {}
): Promise<SearchResult[]> {
  const terms = searchTerms(query)
  const limit = Math.min(Math.max(options.limit ?? 20, 1), 50)
  if (terms.length === 0) return []

  const conditions = [isNull(pages.deletedAt), eq(pages.createdBy, userId)]
  if (options.workspaceId) conditions.push(eq(pages.workspaceId, options.workspaceId))

  for (const term of terms) {
    const plain = `%${escapeLike(term)}%`
    // The body is stored as JSON, where quotes and backslashes are escaped.
    const inJson = `%${escapeLike(JSON.stringify(term).slice(1, -1))}%`
    conditions.push(
      or(
        sql`lower(${pages.title}) like ${plain} escape '\\'`,
        sql`lower(${pages.content}) like ${inJson} escape '\\'`
      )!
    )
  }

  if (options.tagIds && options.tagIds.length > 0) {
    const tagged = await db
      .select({ pageId: pageTags.pageId })
      .from(pageTags)
      .where(inArray(pageTags.tagId, options.tagIds.slice(0, 20)))
    const ids = [...new Set(tagged.map((row) => row.pageId))]
    if (ids.length === 0) return []
    conditions.push(inArray(pages.id, ids.slice(0, 900)))
  }

  const candidates = await db
    .select({
      id: pages.id,
      title: pages.title,
      icon: pages.icon,
      workspaceId: pages.workspaceId,
      path: pages.path,
      content: pages.content,
      updatedAt: pages.updatedAt,
    })
    .from(pages)
    .where(and(...conditions))
    .limit(CANDIDATE_LIMIT)

  const matched = candidates
    .map((page) => {
      const body = pageText(page.content)
      const inTitle = matchesAll(page.title, terms)
      if (!inTitle && !matchesAll(`${page.title}\n${body}`, terms)) return null
      return {
        page,
        body,
        matchedIn: (inTitle ? 'title' : 'content') as 'title' | 'content',
        score: scoreMatch(page.title, body, terms),
      }
    })
    .filter((entry): entry is NonNullable<typeof entry> => entry !== null)
    .sort((a, b) => b.score - a.score || b.page.updatedAt.getTime() - a.page.updatedAt.getTime())
    .slice(0, limit)

  if (matched.length === 0) return []

  // Breadcrumb titles and tags for the results, in two queries rather than one per page.
  const ancestorIds = [...new Set(matched.flatMap((m) => (Array.isArray(m.page.path) ? m.page.path : [])))]
  const ancestors = ancestorIds.length
    ? await db
        .select({ id: pages.id, title: pages.title })
        .from(pages)
        .where(and(inArray(pages.id, ancestorIds.slice(0, 900)), eq(pages.createdBy, userId)))
    : []
  const titleOf = new Map(ancestors.map((a) => [a.id, a.title]))

  const tagRows = await db
    .select({ pageId: pageTags.pageId, id: tags.id, name: tags.name, color: tags.color })
    .from(pageTags)
    .innerJoin(tags, eq(tags.id, pageTags.tagId))
    .where(inArray(pageTags.pageId, matched.map((m) => m.page.id)))
  const tagsOf = new Map<string, SearchResult['tags']>()
  for (const row of tagRows) {
    const list = tagsOf.get(row.pageId) || []
    list.push({ id: row.id, name: row.name, color: row.color })
    tagsOf.set(row.pageId, list)
  }

  return matched.map(({ page, body, matchedIn, score }) => ({
    id: page.id,
    title: page.title,
    icon: page.icon,
    workspaceId: page.workspaceId,
    path: Array.isArray(page.path) ? page.path : [],
    breadcrumb: (Array.isArray(page.path) ? page.path : []).map((id) => titleOf.get(id)).filter((t): t is string => !!t),
    snippet: makeSnippet(body, terms),
    matchedIn,
    score,
    tags: tagsOf.get(page.id) || [],
    updatedAt: page.updatedAt.toISOString(),
  }))
}
