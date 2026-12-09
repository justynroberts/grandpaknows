import { redirect } from 'next/navigation'
import { validateRequest } from '@/lib/auth'
import { db } from '@/lib/db'
import { pages } from '@/lib/db/schema'
import { and, eq, isNull } from 'drizzle-orm'
import { ensureWorkspaceForUser } from '@/lib/db/tenancy'
import { WorkspaceLayout } from './workspace-layout'

export default async function Layout({
  children,
}: {
  children: React.ReactNode
}) {
  const { user } = await validateRequest()

  if (!user) {
    redirect('/login')
  }

  // Only this user's workspace and pages ever reach the client.
  const workspace = await ensureWorkspaceForUser(user)

  const allPages = await db.query.pages.findMany({
    where: and(isNull(pages.deletedAt), eq(pages.createdBy, user.id)),
    orderBy: (pages, { asc }) => [asc(pages.position)],
  })

  // Serialize dates for client component
  const serializedPages = allPages.map(page => ({
    ...page,
    createdAt: page.createdAt.toISOString(),
    updatedAt: page.updatedAt.toISOString(),
    deletedAt: page.deletedAt ? page.deletedAt.toISOString() : null,
  }))

  return (
    <WorkspaceLayout
      pages={serializedPages as any}
      workspaceName={workspace.name}
      workspaceId={workspace.id}
    >
      {children}
    </WorkspaceLayout>
  )
}
