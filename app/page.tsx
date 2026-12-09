import { redirect } from 'next/navigation'
import { validateRequest } from '@/lib/auth'
import { db } from '@/lib/db'
import { pages } from '@/lib/db/schema'
import { and, desc, eq, isNull } from 'drizzle-orm'
import { ensureWorkspaceForUser } from '@/lib/db/tenancy'

export default async function HomePage() {
  const { user } = await validateRequest()

  if (!user) {
    redirect('/login')
  }

  await ensureWorkspaceForUser(user)

  const firstPage = await db.query.pages.findFirst({
    where: and(isNull(pages.deletedAt), eq(pages.createdBy, user.id)),
    orderBy: [desc(pages.createdAt)],
  })

  if (firstPage) {
    redirect(`/page/${firstPage.id}`)
  }

  // No pages exist, redirect to workspace home
  redirect('/workspace')
}
