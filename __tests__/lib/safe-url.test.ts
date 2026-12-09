import { safeLinkUrl, safeFileUrl } from '@/lib/safe-url'

describe('safe URLs', () => {
  it('keeps web links', () => {
    expect(safeLinkUrl('https://example.com/a?b=1')).toBe('https://example.com/a?b=1')
    expect(safeLinkUrl(' http://example.com ')).toBe('http://example.com')
  })

  it('drops scriptable and relative links', () => {
    for (const url of ['javascript:alert(1)', 'JaVaScRiPt:alert(1)', 'data:text/html,<script>1</script>', 'vbscript:x', '/relative', '', null, 42]) {
      expect(safeLinkUrl(url)).toBeUndefined()
    }
  })

  it('allows inline files but not scriptable document types', () => {
    expect(safeFileUrl('data:application/pdf;base64,AAAA')).toBe('data:application/pdf;base64,AAAA')
    expect(safeFileUrl('https://example.com/f.pdf')).toBe('https://example.com/f.pdf')
    expect(safeFileUrl('data:text/html,<script>1</script>')).toBeUndefined()
    expect(safeFileUrl('data:image/svg+xml,<svg onload=1>')).toBeUndefined()
    expect(safeFileUrl('javascript:alert(1)')).toBeUndefined()
  })
})
