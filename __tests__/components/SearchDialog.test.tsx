import React from 'react'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { SearchDialog } from '@/components/SearchDialog'

const mockPush = jest.fn()
jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
}))

const mockApiFetch = jest.fn()
jest.mock('@/lib/api-client', () => ({
  apiFetch: (...args: unknown[]) => mockApiFetch(...args),
}))

const page = (id: string, title: string, path: string[] = [], updatedAt = '2026-01-01') => ({
  id,
  title,
  icon: id === '3' ? null : '📝',
  content: null,
  path,
  workspaceId: 'ws1',
  parentId: null,
  createdAt: new Date('2026-01-01'),
  updatedAt: new Date(updatedAt),
}) as never

const pages = [page('1', 'First Page'), page('2', 'Second Page', ['1'], '2026-02-01'), page('3', 'Meeting Notes')]

const result = (over: object = {}) => ({
  id: '2',
  title: 'Second Page',
  icon: '📝',
  breadcrumb: ['First Page'],
  snippet: '…the pool was resized at 14:31…',
  matchedIn: 'content',
  tags: [],
  ...over,
})

function respondWith(results: object[], ok = true) {
  mockApiFetch.mockImplementation((url: string) => {
    if (url.startsWith('/api/tags')) return Promise.resolve({ ok: true, json: () => Promise.resolve({ tags: [] }) })
    return Promise.resolve({ ok, json: () => Promise.resolve({ results }) })
  })
}

describe('SearchDialog', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    respondWith([])
  })

  it('renders nothing when closed', () => {
    render(<SearchDialog open={false} onOpenChange={jest.fn()} pages={pages} />)
    expect(screen.queryByPlaceholderText('Ask Grandpa...')).not.toBeInTheDocument()
  })

  it('lists recent pages, newest first, before anything is typed', () => {
    render(<SearchDialog open onOpenChange={jest.fn()} pages={pages} />)
    const options = screen.getAllByRole('option')
    expect(options).toHaveLength(3)
    expect(options[0]).toHaveTextContent('Second Page')
    expect(options[0]).toHaveTextContent('in First Page')
    expect(mockApiFetch).not.toHaveBeenCalledWith(expect.stringContaining('/api/search'))
  })

  it('uses a default icon when a page has none', () => {
    render(<SearchDialog open onOpenChange={jest.fn()} pages={pages} />)
    expect(screen.getByRole('option', { name: /Meeting Notes/ })).toHaveTextContent('📄')
  })

  it('searches on the server and shows the snippet and breadcrumb', async () => {
    respondWith([result()])
    render(<SearchDialog open onOpenChange={jest.fn()} pages={pages} />)
    await userEvent.type(screen.getByPlaceholderText('Ask Grandpa...'), 'pool')

    await waitFor(() => expect(screen.getByText(/the pool was resized/)).toBeInTheDocument())
    expect(mockApiFetch).toHaveBeenCalledWith('/api/search?q=pool')
    expect(screen.getAllByRole('option')).toHaveLength(1)
    expect(screen.getByText('in First Page')).toBeInTheDocument()
  })

  it('says so when nothing matches', async () => {
    render(<SearchDialog open onOpenChange={jest.fn()} pages={pages} />)
    await userEvent.type(screen.getByPlaceholderText('Ask Grandpa...'), 'zzz')
    await waitFor(() => expect(screen.getByText("Doesn't ring a bell. Try another word.")).toBeInTheDocument())
  })

  it('reports a failed search instead of pretending there are no results', async () => {
    respondWith([], false)
    render(<SearchDialog open onOpenChange={jest.fn()} pages={pages} />)
    await userEvent.type(screen.getByPlaceholderText('Ask Grandpa...'), 'pool')
    await waitFor(() => expect(screen.getByText('Search is not available right now. Try again.')).toBeInTheDocument())
  })

  it('opens the highlighted result with Enter and clears the box', async () => {
    respondWith([result(), result({ id: '3', title: 'Meeting Notes', breadcrumb: [] })])
    const onOpenChange = jest.fn()
    render(<SearchDialog open onOpenChange={onOpenChange} pages={pages} />)
    const input = screen.getByPlaceholderText('Ask Grandpa...')
    await userEvent.type(input, 'pool')
    await waitFor(() => expect(screen.getAllByRole('option')).toHaveLength(2))
    await userEvent.keyboard('{ArrowDown}{Enter}')

    expect(mockPush).toHaveBeenCalledWith('/page/3')
    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect(input).toHaveValue('')
  })

  it('opens a result when clicked', async () => {
    render(<SearchDialog open onOpenChange={jest.fn()} pages={pages} />)
    await userEvent.click(screen.getAllByRole('option')[1])
    expect(mockPush).toHaveBeenCalledWith('/page/1')
  })

  it('shows an empty message when there are no pages', () => {
    render(<SearchDialog open onOpenChange={jest.fn()} pages={[]} />)
    expect(screen.getByText('No pages yet')).toBeInTheDocument()
  })

  it('has an accessible title and focuses the input', () => {
    render(<SearchDialog open onOpenChange={jest.fn()} pages={pages} />)
    expect(screen.getByText('Search pages')).toBeInTheDocument()
    expect(screen.getByPlaceholderText('Ask Grandpa...')).toHaveFocus()
  })
})
