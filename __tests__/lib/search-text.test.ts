import { extractText, makeSnippet, matchesAll, pageText, scoreMatch, searchTerms } from '@/lib/search-text'

const doc = {
  type: 'doc',
  content: [
    { type: 'heading', attrs: { level: 1 }, content: [{ type: 'text', text: 'Incident review' }] },
    { type: 'paragraph', content: [{ type: 'text', text: 'Checkout latency rose ' }, { type: 'text', marks: [{ type: 'bold' }], text: 'sharply' }] },
    { type: 'pythonBlock', attrs: { code: 'print("pool resized")', output: null } },
    { type: 'imageBlock', attrs: { src: 'data:image/png;base64,AAAA', alt: 'latency graph' } },
  ],
}

describe('search text helpers', () => {
  it('pulls readable text out of a document, including custom block text', () => {
    const text = pageText(doc)
    expect(text).toContain('Incident review')
    expect(text).toContain('Checkout latency rose sharply')
    expect(text).toContain('print("pool resized")')
    expect(text).toContain('latency graph')
  })

  it('does not index block names, attribute keys or inline file data', () => {
    const text = pageText(doc)
    expect(text).not.toContain('paragraph')
    expect(text).not.toContain('pythonBlock')
    expect(text).not.toContain('base64')
  })

  it('copes with missing, malformed and very deep content', () => {
    expect(pageText(null)).toBe('')
    expect(pageText('not a doc')).toBe('')
    expect(pageText({ type: 'doc', content: 'oops' })).toBe('')
    let deep: Record<string, unknown> = { type: 'text', text: 'bottom' }
    for (let i = 0; i < 500; i++) deep = { type: 'x', content: [deep] }
    expect(() => extractText(deep)).not.toThrow()
  })

  it('splits a query into lower-cased terms', () => {
    expect(searchTerms('  Pool   RESIZED ')).toEqual(['pool', 'resized'])
    expect(searchTerms('"quoted"')).toEqual(['quoted'])
    expect(searchTerms('   ')).toEqual([])
  })

  it('requires every term to match', () => {
    expect(matchesAll('The pool was resized', ['pool', 'resized'])).toBe(true)
    expect(matchesAll('The pool was drained', ['pool', 'resized'])).toBe(false)
  })

  it('cuts a snippet around the first match without splitting words', () => {
    const text = 'alpha '.repeat(40) + 'the connection pool was resized at half past two ' + 'omega '.repeat(40)
    const snippet = makeSnippet(text, ['pool'])
    expect(snippet).toContain('connection pool was resized')
    expect(snippet.startsWith('…')).toBe(true)
    expect(snippet.endsWith('…')).toBe(true)
    expect(snippet.length).toBeLessThan(170)
    // The cut lands on a word boundary on both sides.
    expect(snippet).toMatch(/^…alpha /)
    expect(snippet).toMatch(/ \S+…$/)
  })

  it('returns the start of the text when the match is only in the title', () => {
    expect(makeSnippet('short body', ['absent'])).toBe('short body')
    expect(makeSnippet('', ['x'])).toBe('')
  })

  it('ranks title matches above body matches', () => {
    const exact = scoreMatch('Pool', 'nothing', ['pool'])
    const prefix = scoreMatch('Pool sizing guide', 'nothing', ['pool'])
    const body = scoreMatch('Incident review', 'the pool was resized', ['pool'])
    expect(exact).toBeGreaterThan(prefix)
    expect(prefix).toBeGreaterThan(body)
    expect(body).toBeGreaterThan(0)
  })
})
