'use client'

import { useCallback, useEffect, useState, useRef } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { Menu } from '@/components/icons'
import { cn } from '@/lib/utils'
import { Sidebar } from '@/components/sidebar/Sidebar'
import { SearchDialog } from '@/components/SearchDialog'
import { WelcomeTour } from '@/components/WelcomeTour'
import { NotificationPanel, NotificationToggle, getAutoOpenEnabled } from '@/components/notifications/NotificationPanel'
import { PageProvider, usePages } from '@/lib/contexts/PageContext'
import type { Page } from '@/lib/db/schema'
import { apiFetch } from '@/lib/api-client'

interface WorkspaceLayoutProps {
  children: React.ReactNode
  pages: Page[]
  workspaceName: string
  workspaceId: string
}

function WorkspaceContent({
  children,
  workspaceName,
  workspaceId,
}: Omit<WorkspaceLayoutProps, 'pages'>) {
  const router = useRouter()
  const { pages, addPage, removePage, setPages } = usePages()
  const pathname = usePathname()
  const [searchOpen, setSearchOpen] = useState(false)
  // Under 768px the sidebar is a drawer. It closes whenever the route changes.
  const [drawerOpen, setDrawerOpen] = useState(false)
  useEffect(() => {
    setDrawerOpen(false)
  }, [pathname])

  // Replay the entrance when the route changes, without remounting the page.
  const stageRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = stageRef.current
    if (!el) return
    el.classList.remove('gk-enter')
    void el.offsetWidth
    el.classList.add('gk-enter')
  }, [pathname])

  // Tiles marked .gk-spot light up under the pointer.
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const tile = (e.target as Element | null)?.closest?.('.gk-spot') as HTMLElement | null
      if (!tile) return
      const r = tile.getBoundingClientRect()
      tile.style.setProperty('--mx', `${e.clientX - r.left}px`)
      tile.style.setProperty('--my', `${e.clientY - r.top}px`)
    }
    document.addEventListener('pointermove', onMove, { passive: true })
    return () => document.removeEventListener('pointermove', onMove)
  }, [])
  useEffect(() => {
    if (!drawerOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [drawerOpen])
  const [favorites, setFavorites] = useState<Page[]>([])
  const [showTour, setShowTour] = useState(false)
  const [notificationPanelOpen, setNotificationPanelOpen] = useState(false)
  const [unreadNotifications, setUnreadNotifications] = useState(0)
  const prevUnreadRef = useRef<number | null>(null)

  // Check if tour should be shown (from database)
  useEffect(() => {
    async function checkTourStatus() {
      try {
        const res = await apiFetch('/api/user/tour')
        if (res.ok) {
          const data = await res.json()
          // The tour is for a first visit on a screen with room for it. It is
          // marked as seen as soon as it is shown, so it never comes back.
          if (!data.hasSeenTour && window.matchMedia('(min-width: 768px)').matches) {
            setTimeout(() => setShowTour(true), 1000)
            apiFetch('/api/user/tour', { method: 'POST' }).catch(() => {})
          }
        }
      } catch (error) {
        console.error('Failed to check tour status:', error)
      }
    }
    checkTourStatus()
  }, [])

  // Fetch favorites
  useEffect(() => {
    async function loadFavorites() {
      try {
        const res = await apiFetch('/api/favorites')
        if (res.ok) {
          const data = await res.json()
          setFavorites(data.favorites || [])
        }
      } catch (error) {
        console.error('Failed to load favorites:', error)
      }
    }
    loadFavorites()
  }, [])

  const handleCreatePage = useCallback(async (parentId?: string) => {
    try {
      const res = await apiFetch('/api/pages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workspaceId,
          parentId: parentId || null,
          title: 'Untitled',
        }),
      })

      if (res.ok) {
        const { page } = await res.json()
        addPage(page)
        router.push(`/page/${page.id}`)
      }
    } catch (error) {
      console.error('Failed to create page:', error)
    }
  }, [workspaceId, router, addPage])

  const handleDeletePage = useCallback(async (pageId: string) => {
    try {
      const res = await apiFetch(`/api/pages/${pageId}`, {
        method: 'DELETE',
      })

      if (res.ok) {
        removePage(pageId)
        router.push('/')
      }
    } catch (error) {
      console.error('Failed to delete page:', error)
    }
  }, [router, removePage])

  const handleDuplicatePage = useCallback(async (pageId: string) => {
    try {
      const res = await apiFetch(`/api/pages/${pageId}/duplicate`, {
        method: 'POST',
      })

      if (res.ok) {
        const { page } = await res.json()
        addPage(page)
        router.push(`/page/${page.id}`)
      }
    } catch (error) {
      console.error('Failed to duplicate page:', error)
    }
  }, [router, addPage])

  const handleReorderPages = useCallback(async (pageIds: string[]) => {
    // Optimistically update local state
    const reorderedPages = pages.map(p => {
      const newPosition = pageIds.indexOf(p.id)
      if (newPosition !== -1) {
        return { ...p, position: newPosition }
      }
      return p
    })
    setPages(reorderedPages)

    // Persist to backend
    try {
      await apiFetch('/api/pages/reorder', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pageIds }),
      })
    } catch (error) {
      console.error('Failed to reorder pages:', error)
    }
  }, [pages, setPages])

  const handleMovePage = useCallback(async (pageId: string, newParentId: string | null) => {
    // Optimistically update local state
    const movedPages = pages.map(p => {
      if (p.id === pageId) {
        return { ...p, parentId: newParentId }
      }
      return p
    })
    setPages(movedPages)

    // Persist to backend
    try {
      await apiFetch('/api/pages/move', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pageId, newParentId }),
      })
    } catch (error) {
      console.error('Failed to move page:', error)
    }
  }, [pages, setPages])

  // Fetch unread notifications count and auto-open panel on new notifications
  useEffect(() => {
    async function fetchUnreadCount() {
      try {
        const res = await apiFetch('/api/notifications?status=unread&limit=1')
        if (res.ok) {
          const data = await res.json()
          const newCount = data.unread_count || 0

          // Auto-open panel if new notification arrived (count increased) and setting enabled
          if (prevUnreadRef.current !== null && newCount > prevUnreadRef.current && getAutoOpenEnabled()) {
            setNotificationPanelOpen(true)
          }

          prevUnreadRef.current = newCount
          setUnreadNotifications(newCount)
        }
      } catch (error) {
        console.error('Failed to fetch notifications:', error)
      }
    }
    fetchUnreadCount()
    // Check every 30 seconds, and only while the tab is in view.
    const interval = setInterval(() => {
      if (!document.hidden) fetchUnreadCount()
    }, 30000)
    const onVisible = () => {
      if (!document.hidden) fetchUnreadCount()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      clearInterval(interval)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [])

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Cmd/Ctrl + K for search
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        setSearchOpen(true)
      }
      // Cmd/Ctrl + Shift + N for notifications
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key === 'n') {
        e.preventDefault()
        setNotificationPanelOpen(prev => !prev)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  return (
    <div className="gk-shell">
      {/* Phone: a menu button and a dimmed backdrop for the drawer */}
      <button
        type="button"
        onClick={() => setDrawerOpen(true)}
        aria-label="Open navigation"
        aria-expanded={drawerOpen}
        className="md:hidden fixed top-3 left-3 z-40 flex h-11 w-11 items-center justify-center rounded-lg border bg-card text-foreground glass"
      >
        <Menu className="h-5 w-5" />
      </button>
      {drawerOpen && (
        <div
          className="md:hidden fixed inset-0 z-40 bg-black/50"
          onClick={() => setDrawerOpen(false)}
          aria-hidden="true"
        />
      )}
      <div
        className={cn(
          'fixed inset-y-0 left-0 z-50 max-w-[85vw] transition-transform duration-200 ease-out md:static md:z-auto md:max-w-none md:translate-x-0',
          drawerOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <Sidebar
          pages={pages}
          favorites={favorites}
          workspaceName={workspaceName}
          onCreatePage={handleCreatePage}
          onDeletePage={handleDeletePage}
          onDuplicatePage={handleDuplicatePage}
          onReorderPages={handleReorderPages}
          onMovePage={handleMovePage}
          onSearch={() => {
            setDrawerOpen(false)
            setSearchOpen(true)
          }}
        />
      </div>
      {/* The pane itself does not scroll, so its edge light and sheen stay put. */}
      <main className="gk-pane gk-stage gk-rim flex-1 min-w-0 overflow-hidden">
        <div className="h-full overflow-auto pt-14 md:pt-0" data-stage-scroll>
          <div ref={stageRef} className="gk-enter min-h-full">
            {children}
          </div>
        </div>
      </main>

      {/* Notification toggle button - fixed position */}
      <div className="fixed top-4 right-4 z-40">
        <NotificationToggle
          onClick={() => setNotificationPanelOpen(true)}
          unreadCount={unreadNotifications}
        />
      </div>

      {/* Notification Panel */}
      <NotificationPanel
        isOpen={notificationPanelOpen}
        onClose={() => setNotificationPanelOpen(false)}
      />

      <SearchDialog
        open={searchOpen}
        onOpenChange={setSearchOpen}
        pages={pages}
        workspaceId={workspaceId}
      />
      {showTour && (
        <WelcomeTour onComplete={() => setShowTour(false)} />
      )}
    </div>
  )
}

export function WorkspaceLayout({
  children,
  pages,
  workspaceName,
  workspaceId,
}: WorkspaceLayoutProps) {
  return (
    <PageProvider initialPages={pages}>
      <WorkspaceContent
        workspaceName={workspaceName}
        workspaceId={workspaceId}
      >
        {children}
      </WorkspaceContent>
    </PageProvider>
  )
}
