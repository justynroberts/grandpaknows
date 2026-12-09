import { NextRequest, NextResponse } from 'next/server'
import { validateRequest } from '@/lib/auth'
import { searchPages } from '@/lib/search'

export const dynamic = 'force-dynamic'

/** Search the signed-in user's pages by title and body text. */
export async function GET(request: NextRequest) {
  try {
    const { user } = await validateRequest()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const params = request.nextUrl.searchParams
    const query = (params.get('q') || '').slice(0, 200)
    const tagIds = (params.get('tags') || '').split(',').map((t) => t.trim()).filter(Boolean)

    const results = await searchPages(user.id, query, { tagIds, limit: 20 })
    return NextResponse.json({ results })
  } catch (error) {
    console.error('Search failed:', error)
    return NextResponse.json({ error: 'Search failed' }, { status: 500 })
  }
}
