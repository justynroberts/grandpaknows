import { NextRequest, NextResponse } from 'next/server'
import { validatePageInput } from '@/lib/page-input'
import { validateApiKey, READ_ONLY_KEY_ERROR } from '@/lib/api-key'
import { userHasWorkspaceAccess } from '@/lib/db/tenancy'
import { db } from '@/lib/db'
import { pages, apiKeys, notifications } from '@/lib/db/schema'
import { eq, isNull, and, desc } from 'drizzle-orm'
import { ulid } from 'ulid'
import { createHash } from 'crypto'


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
    const workspaceId = searchParams.get('workspace_id')
    const parentId = searchParams.get('parent_id')
    const limit = parseInt(searchParams.get('limit') || '50')

    // TENANT ISOLATION: always filter by API key owner's pages only
    let whereClause = and(isNull(pages.deletedAt), eq(pages.createdBy, auth.userId))!

    if (workspaceId) {
      whereClause = and(whereClause, eq(pages.workspaceId, workspaceId))!
    }

    if (parentId === 'null') {
      whereClause = and(whereClause, isNull(pages.parentId))!
    } else if (parentId) {
      whereClause = and(whereClause, eq(pages.parentId, parentId))!
    }

    const allPages = await db.query.pages.findMany({
      where: whereClause,
      orderBy: [desc(pages.createdAt)],
      limit: limit + 1,
    })

    const hasMore = allPages.length > limit
    const resultPages = hasMore ? allPages.slice(0, -1) : allPages
    const nextCursor = hasMore ? resultPages[resultPages.length - 1]?.id : null

    return NextResponse.json({
      pages: resultPages.map(page => ({
        id: page.id,
        workspace_id: page.workspaceId,
        parent_id: page.parentId,
        title: page.title,
        icon: page.icon,
        cover: page.cover,
        path: page.path,
        depth: page.depth,
        position: page.position,
        is_template: page.isTemplate,
        properties: page.properties,
        created_at: page.createdAt.toISOString(),
        updated_at: page.updatedAt.toISOString(),
      })),
      has_more: hasMore,
      next_cursor: nextCursor,
    })
  } catch (error) {
    console.error('API v1 GET /pages error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await validateApiKey(request)
    if (!auth) {
      return NextResponse.json(
        { error: 'Unauthorized', message: 'Valid API key required' },
        { status: 401 }
      )
    }
    if (!auth.canWrite) {
      return NextResponse.json(READ_ONLY_KEY_ERROR, { status: 403 })
    }

    const body = await request.json().catch(() => null)
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return NextResponse.json({ error: 'Request body must be a JSON object' }, { status: 400 })
    }
    const invalid = validatePageInput(body)
    if (invalid) {
      return NextResponse.json({ error: invalid.error }, { status: invalid.status })
    }
    const { workspace_id, parent_id, title, icon, properties, content } = body

    if (!workspace_id) {
      return NextResponse.json(
        { error: 'Bad request', message: 'workspace_id is required' },
        { status: 400 }
      )
    }

    if (!(await userHasWorkspaceAccess(auth.userId, workspace_id))) {
      return NextResponse.json(
        { error: 'Not found', message: 'workspace_id does not exist' },
        { status: 404 }
      )
    }

    // Get parent info if parent_id provided (only from user's own pages)
    let path: string[] = []
    let depth = 0

    if (parent_id) {
      const parent = await db.query.pages.findFirst({
        where: and(eq(pages.id, parent_id), eq(pages.workspaceId, workspace_id), eq(pages.createdBy, auth.userId)),
      })
      if (!parent) {
        return NextResponse.json(
          { error: 'Bad request', message: 'parent_id does not exist' },
          { status: 400 }
        )
      }
      path = [...(parent.path || []), parent.id]
      depth = (parent.depth || 0) + 1
    }

    // Get position (among user's own pages only)
    const siblings = await db.query.pages.findMany({
      where: parent_id
        ? and(eq(pages.parentId, parent_id), isNull(pages.deletedAt), eq(pages.createdBy, auth.userId))
        : and(eq(pages.workspaceId, workspace_id), isNull(pages.parentId), isNull(pages.deletedAt), eq(pages.createdBy, auth.userId)),
    })
    const position = siblings.length

    const pageId = ulid()
    const now = new Date()

    const [newPage] = await db.insert(pages).values({
      id: pageId,
      workspaceId: workspace_id,
      parentId: parent_id || null,
      title: title || 'Untitled',
      icon: icon || null,
      path,
      depth,
      position,
      properties: properties || {},
      content: content || {
        type: 'doc',
        content: [{ type: 'paragraph' }],
      },
      createdAt: now,
      updatedAt: now,
      createdBy: auth.userId,
      lastEditedBy: auth.userId,
    }).returning()

    // Create notification for API-created page
    try {
      await db.insert(notifications).values({
        id: ulid(),
        userId: auth.userId,
        type: 'page_created',
        title: 'New page created',
        message: `"${newPage.title}" was created via API`,
        pageId: newPage.id,
        linkUrl: `/page/${newPage.id}`,
        linkText: 'View page',
        status: 'unread',
        createdAt: now,
      })
    } catch (notifError) {
      console.error('Failed to create notification:', notifError)
    }

    return NextResponse.json({
      page: {
        id: newPage.id,
        workspace_id: newPage.workspaceId,
        parent_id: newPage.parentId,
        title: newPage.title,
        icon: newPage.icon,
        path: newPage.path,
        depth: newPage.depth,
        position: newPage.position,
        properties: newPage.properties,
        created_at: newPage.createdAt.toISOString(),
        updated_at: newPage.updatedAt.toISOString(),
      },
    }, { status: 201 })
  } catch (error) {
    console.error('API v1 POST /pages error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
