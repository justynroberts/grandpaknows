'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { Search, FileText, Tag as TagIcon } from '@/components/icons'
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from '@/components/ui/dialog'
import { VisuallyHidden } from '@/components/ui/visually-hidden'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import type { Page, Tag } from '@/lib/db/schema'
import { apiFetch } from '@/lib/api-client'

interface SearchDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  pages: Page[]
  workspaceId?: string
}

interface Result {
  id: string
  title: string
  icon: string | null
  breadcrumb: string[]
  snippet: string
  matchedIn: 'title' | 'content'
  tags: { id: string; name: string; color: string }[]
}

/**
 * Search over page titles and body text. Matching happens on the server
 * (/api/search); with an empty box the dialog lists recent pages instead.
 */
export function SearchDialog({ open, onOpenChange, pages, workspaceId }: SearchDialogProps) {
  const router = useRouter()
  const [query, setQuery] = useState('')
  const [allTags, setAllTags] = useState<Tag[]>([])
  const [selectedTags, setSelectedTags] = useState<string[]>([])
  const [results, setResults] = useState<Result[]>([])
  const [searching, setSearching] = useState(false)
  const [failed, setFailed] = useState(false)
  const [active, setActive] = useState(0)
  const requestRef = useRef(0)

  useEffect(() => {
    if (!open || !workspaceId) return
    apiFetch(`/api/tags?workspace_id=${workspaceId}`)
      .then((res) => (res.ok ? res.json() : { tags: [] }))
      .then((data) => setAllTags(data.tags || []))
      .catch(() => setAllTags([]))
  }, [open, workspaceId])

  const trimmed = query.trim()
  const filtering = trimmed.length > 0

  // Debounced server search. A newer request always wins over an older reply.
  useEffect(() => {
    if (!open || !filtering) {
      setResults([])
      setSearching(false)
      setFailed(false)
      return
    }
    const id = ++requestRef.current
    setSearching(true)
    const timer = setTimeout(async () => {
      try {
        const params = new URLSearchParams({ q: trimmed })
        if (selectedTags.length > 0) params.set('tags', selectedTags.join(','))
        const res = await apiFetch(`/api/search?${params}`)
        if (id !== requestRef.current) return
        if (!res.ok) throw new Error('search failed')
        const data = await res.json()
        setResults(data.results || [])
        setFailed(false)
      } catch {
        if (id !== requestRef.current) return
        setResults([])
        setFailed(true)
      } finally {
        if (id === requestRef.current) setSearching(false)
      }
    }, 150)
    return () => clearTimeout(timer)
  }, [open, filtering, trimmed, selectedTags])

  useEffect(() => {
    setActive(0)
  }, [trimmed, selectedTags, open])

  const titleOf = new Map(pages.map((page) => [page.id, page.title]))
  const recent: Result[] = filtering
    ? []
    : [...pages]
        .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
        .slice(0, 10)
        .map((page) => ({
          id: page.id,
          title: page.title,
          icon: page.icon,
          breadcrumb: (page.path || []).map((id) => titleOf.get(id) || '').filter(Boolean),
          snippet: '',
          matchedIn: 'title' as const,
          tags: [],
        }))
  const shown = filtering ? results : recent

  const toggleTag = (tagId: string) => {
    setSelectedTags((prev) => (prev.includes(tagId) ? prev.filter((id) => id !== tagId) : [...prev, tagId]))
  }

  const handleSelect = (pageId: string) => {
    router.push(`/page/${pageId}`)
    onOpenChange(false)
    setQuery('')
    setSelectedTags([])
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((i) => Math.min(i + 1, shown.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((i) => Math.max(i - 1, 0))
    } else if (e.key === 'Enter' && shown[active]) {
      e.preventDefault()
      handleSelect(shown[active].id)
    }
  }

  let emptyMessage = 'No pages found'
  if (failed) emptyMessage = 'Search is not available right now. Try again.'
  else if (filtering && searching) emptyMessage = 'Searching...'
  else if (filtering) emptyMessage = "Doesn't ring a bell. Try another word."
  else if (pages.length === 0) emptyMessage = 'No pages yet'

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="p-0 gap-0 max-w-xl">
        <VisuallyHidden>
          <DialogTitle>Search pages</DialogTitle>
        </VisuallyHidden>
        <div className="flex items-center border-b px-3">
          <Search className="h-4 w-4 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Ask Grandpa..."
            aria-label="Search pages"
            role="combobox"
            aria-expanded={shown.length > 0}
            aria-controls="search-results"
            aria-activedescendant={shown[active] ? `search-result-${shown[active].id}` : undefined}
            className="border-0 focus-visible:ring-0 focus-visible:ring-offset-0"
            autoFocus
          />
        </div>

        {allTags.length > 0 && (
          <div className="flex items-center gap-2 px-3 py-2 border-b overflow-x-auto">
            <TagIcon className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />
            {allTags.map((tag) => (
              <button
                key={tag.id}
                type="button"
                onClick={() => toggleTag(tag.id)}
                aria-pressed={selectedTags.includes(tag.id)}
                className={`px-2 py-0.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${
                  selectedTags.includes(tag.id) ? 'text-white' : 'bg-muted text-muted-foreground hover:bg-accent'
                }`}
                style={selectedTags.includes(tag.id) ? { backgroundColor: tag.color } : {}}
              >
                {tag.name}
              </button>
            ))}
            {selectedTags.length > 0 && (
              <button
                type="button"
                onClick={() => setSelectedTags([])}
                className="px-2 py-0.5 rounded-full text-xs text-muted-foreground hover:text-foreground"
              >
                Clear
              </button>
            )}
          </div>
        )}

        <ScrollArea className="max-h-80">
          {shown.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground" role="status">
              <FileText className="h-8 w-8 mx-auto mb-2" />
              <p>{emptyMessage}</p>
            </div>
          ) : (
            <div className="p-2" id="search-results" role="listbox" aria-label={filtering ? 'Search results' : 'Recent pages'}>
              {!filtering && <p className="px-3 pb-1 text-xs text-muted-foreground">Recent</p>}
              {shown.map((result, index) => (
                <button
                  key={result.id}
                  id={`search-result-${result.id}`}
                  type="button"
                  role="option"
                  aria-selected={index === active}
                  onClick={() => handleSelect(result.id)}
                  onMouseEnter={() => setActive(index)}
                  className={`flex items-start gap-3 w-full px-3 py-2 text-left rounded-md transition-colors ${
                    index === active ? 'bg-accent' : 'hover:bg-accent'
                  }`}
                >
                  <span className="text-lg leading-6">{result.icon || '📄'}</span>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{result.title || 'Untitled'}</p>
                    {result.breadcrumb.length > 0 && (
                      <p className="text-xs text-muted-foreground truncate">in {result.breadcrumb.join(' / ')}</p>
                    )}
                    {result.snippet && result.matchedIn === 'content' && (
                      <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">{result.snippet}</p>
                    )}
                    {result.tags.length > 0 && (
                      <div className="flex gap-1 mt-1">
                        {result.tags.slice(0, 3).map((tag) => (
                          <span
                            key={tag.id}
                            className="px-1.5 py-0.5 rounded text-[10px] text-white"
                            style={{ backgroundColor: tag.color }}
                          >
                            {tag.name}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </button>
              ))}
            </div>
          )}
        </ScrollArea>
      </DialogContent>
    </Dialog>
  )
}
