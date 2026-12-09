import { NextRequest, NextResponse } from 'next/server'
import { validateApiKey } from '@/lib/api-key'
import { searchPages } from '@/lib/search'
import { searchTerms } from '@/lib/search-text'

function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

/** The title as HTML-safe text with each matching term wrapped in <mark>. */
function highlight(title: string, terms: string[]): string {
  let html = escapeHtml(title)
  for (const term of terms) {
    const pattern = escapeHtml(term).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    html = html.replace(new RegExp(`(${pattern})(?![^<]*>)`, 'gi'), '<mark>$1</mark>')
  }
  return html
}

export async function GET(request: NextRequest) {
  try {
    const auth = await validateApiKey(request)
    if (!auth) {
      return NextResponse.json(
        { error: 'Unauthorized', message: 'Valid API key required' },
        { status: 401 }
      )
    }

    const searchParams = request.nextUrl.searchParams
    const query = (searchParams.get('q') || '').slice(0, 200)
    const workspaceId = searchParams.get('workspace_id')
    const limit = Math.min(Math.max(parseInt(searchParams.get('limit') || '20', 10) || 20, 1), 50)

    if (!query.trim()) {
      return NextResponse.json(
        { error: 'Bad request', message: 'Query parameter q is required' },
        { status: 400 }
      )
    }

    const startTime = Date.now()
    // Only the key owner's pages are searched, by title and body text.
    const results = await searchPages(auth.userId, query, { workspaceId, limit })
    const terms = searchTerms(query)

    return NextResponse.json({
      results: results.map((result) => ({
        type: 'page',
        id: result.id,
        title: result.title,
        icon: result.icon,
        path: result.path,
        workspace_id: result.workspaceId,
        highlight: highlight(result.title, terms),
        snippet: result.snippet,
        matched_in: result.matchedIn,
        score: Math.min(1, result.score / 100),
      })),
      total: results.length,
      took_ms: Date.now() - startTime,
    })
  } catch (error) {
    console.error('API v1 GET /search error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
