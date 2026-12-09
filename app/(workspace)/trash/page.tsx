import { redirect } from 'next/navigation'
import { db } from '@/lib/db'
import { pages } from '@/lib/db/schema'
import { and, eq, isNotNull, desc } from 'drizzle-orm'
import { validateRequest } from '@/lib/auth'
import { TrashList } from './trash-list'

export default async function TrashPage() {
  const { user } = await validateRequest()
  if (!user) {
    redirect('/login')
  }

  const deletedPages = await db.query.pages.findMany({
    where: and(isNotNull(pages.deletedAt), eq(pages.createdBy, user.id)),
    orderBy: [desc(pages.deletedAt)],
  })

  return (
    <div className="max-w-3xl mx-auto px-8 py-12">
      <h1 className="text-3xl font-bold mb-2">Trash</h1>
      <p className="text-muted-foreground mb-8">
        Deleted pages stay here until you restore or remove them.
      </p>
      <TrashList pages={deletedPages} />
    </div>
  )
}
