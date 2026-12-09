// MIT License - Copyright (c) fintonlabs.com
import { NextRequest, NextResponse } from 'next/server'
import { validateApiKey, READ_ONLY_KEY_ERROR } from '@/lib/api-key'
import { db } from '@/lib/db'
import { getPageForUser } from '@/lib/db/tenancy'
import { pages, apiKeys } from '@/lib/db/schema'
import { eq, and } from 'drizzle-orm'
import { createHash } from 'crypto'

interface RouteParams {
  params: Promise<{
    id: string
  }>
}


// POST - Move page to new parent
export async function POST(request: NextRequest, { params }: RouteParams) {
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

    const { id } = await params
    const body = await request.json()
    const { parent_id } = body

    // Get the page
    // TENANT ISOLATION: verify API key user owns this page
    const page = await getPageForUser(auth.userId, id)

    if (!page || page.deletedAt) {
      return NextResponse.json(
        { error: 'Not found', message: 'Page not found' },
        { status: 404 }
      )
    }

    // Prevent moving to self
    if (parent_id === id) {
      return NextResponse.json(
        { error: 'Bad request', message: 'Cannot move page to itself' },
        { status: 400 }
      )
    }

    // Calculate new path and depth
    let newPath: string[] = []
    let newDepth = 0

    if (parent_id) {
      // TENANT ISOLATION: verify API key user owns parent page too
      const parent = await getPageForUser(auth.userId, parent_id)

      if (!parent) {
        return NextResponse.json(
          { error: 'Bad request', message: 'Parent page not found' },
          { status: 400 }
        )
      }

      // Prevent circular reference
      if (parent.path?.includes(id)) {
        return NextResponse.json(
          { error: 'Bad request', message: 'Cannot move page to its own descendant' },
          { status: 400 }
        )
      }

      newPath = [...(parent.path || []), parent.id]
      newDepth = (parent.depth || 0) + 1
    }

    // Update the page
    const [updatedPage] = await db
      .update(pages)
      .set({
        parentId: parent_id || null,
        path: newPath,
        depth: newDepth,
        updatedAt: new Date(),
        lastEditedBy: auth.userId,
      })
      .where(eq(pages.id, id))
      .returning()

    return NextResponse.json({
      page: {
        id: updatedPage.id,
        workspace_id: updatedPage.workspaceId,
        parent_id: updatedPage.parentId,
        title: updatedPage.title,
        icon: updatedPage.icon,
        path: updatedPage.path,
        depth: updatedPage.depth,
        updated_at: updatedPage.updatedAt.toISOString(),
      },
    })
  } catch (error) {
    console.error('API v1 POST /pages/[id]/move error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
