import React from 'react'
import { render, screen } from '@testing-library/react'
import { ThemeProvider, themeScript } from '@/components/ThemeProvider'
import { PALETTES, themeCss, LEGACY_THEMES, saveChoice } from '@/lib/themes'

let store: Record<string, string> = {}
const localStorageMock = {
  getItem: jest.fn((key: string) => (key in store ? store[key] : null)),
  setItem: jest.fn((key: string, value: string) => {
    store[key] = value
  }),
  removeItem: jest.fn((key: string) => {
    delete store[key]
  }),
  clear: jest.fn(() => {
    store = {}
  }),
}
Object.defineProperty(window, 'localStorage', { value: localStorageMock })

let systemDark = false
window.matchMedia = jest.fn().mockImplementation((query: string) => ({
  matches: query.includes('dark') ? systemDark : false,
  media: query,
  addEventListener: jest.fn(),
  removeEventListener: jest.fn(),
}))

function renderProvider() {
  render(
    <ThemeProvider>
      <div>Content</div>
    </ThemeProvider>
  )
}

const root = () => document.documentElement

describe('ThemeProvider', () => {
  beforeEach(() => {
    store = {}
    systemDark = false
    document.documentElement.className = ''
    document.documentElement.removeAttribute('data-palette')
    document.documentElement.removeAttribute('data-mode')
    document.documentElement.removeAttribute('data-motion')
    document.body.className = ''
  })

  it('renders children', () => {
    renderProvider()
    expect(screen.getByText('Content')).toBeInTheDocument()
  })

  it('defaults to the amber palette in dark mode', () => {
    renderProvider()
    expect(root().getAttribute('data-palette')).toBe('amber')
    expect(root().getAttribute('data-mode')).toBe('dark')
    expect(root().classList.contains('dark')).toBe(true)
    expect(root().getAttribute('data-motion')).toBe('full')
  })

  it('applies a saved palette and light mode', () => {
    store = { palette: 'sage', mode: 'light' }
    renderProvider()
    expect(root().getAttribute('data-palette')).toBe('sage')
    expect(root().getAttribute('data-mode')).toBe('light')
    expect(root().classList.contains('dark')).toBe(false)
  })

  it('ignores an unknown palette', () => {
    store = { palette: 'not-a-palette', mode: 'light' }
    renderProvider()
    expect(root().getAttribute('data-palette')).toBe('amber')
  })

  it('follows the system in system mode', () => {
    store = { palette: 'plum', mode: 'system' }
    systemDark = true
    renderProvider()
    expect(root().getAttribute('data-mode')).toBe('dark')

    systemDark = false
    document.documentElement.className = ''
    renderProvider()
    expect(root().getAttribute('data-mode')).toBe('light')
  })

  it.each(Object.entries(LEGACY_THEMES).filter(([, [, mode]]) => mode !== 'system'))(
    'maps the old "%s" theme onto a palette and mode',
    (old, [palette, mode]) => {
      store = { theme: old }
      renderProvider()
      expect(root().getAttribute('data-palette')).toBe(palette)
      expect(root().getAttribute('data-mode')).toBe(mode)
    }
  )

  it('prefers the new settings over the old theme', () => {
    store = { theme: 'forest', palette: 'rose', mode: 'light' }
    renderProvider()
    expect(root().getAttribute('data-palette')).toBe('rose')
    expect(root().getAttribute('data-mode')).toBe('light')
  })

  it('applies calm motion', () => {
    store = { motion: 'calm' }
    renderProvider()
    expect(root().getAttribute('data-motion')).toBe('calm')
  })

  it('applies the default face, and maps a retired serif onto Literata', () => {
    renderProvider()
    expect(document.body.classList.contains('font-grotesk')).toBe(true)

    store = { font: 'merriweather' }
    renderProvider()
    expect(document.body.classList.contains('font-literata')).toBe(true)
    expect(document.body.classList.contains('font-grotesk')).toBe(false)
  })

  it('saveChoice stores and applies at once', () => {
    renderProvider()
    saveChoice('palette', 'ember')
    saveChoice('mode', 'light')
    expect(store.palette).toBe('ember')
    expect(root().getAttribute('data-palette')).toBe('ember')
    expect(root().getAttribute('data-mode')).toBe('light')
  })
})

describe('themeScript', () => {
  it('is a self-invoking function guarded by try/catch', () => {
    expect(themeScript).toMatch(/^\(function\(\)\{try\{/)
    expect(themeScript).toMatch(/\}\)\(\);$/)
    expect(themeScript).toContain('catch')
  })

  it('applies the saved choice when run on its own', () => {
    store = { palette: 'harbour', mode: 'light', motion: 'calm' }
    // eslint-disable-next-line no-new-func
    new Function(themeScript)()
    expect(root().getAttribute('data-palette')).toBe('harbour')
    expect(root().getAttribute('data-mode')).toBe('light')
    expect(root().getAttribute('data-motion')).toBe('calm')
  })
})

describe('themeCss', () => {
  const css = themeCss()

  it('defines every palette in both modes', () => {
    for (const p of PALETTES) {
      expect(css).toContain(`[data-palette="${p.id}"][data-mode="light"]{`)
      expect(css).toContain(`[data-palette="${p.id}"][data-mode="dark"]{`)
    }
  })

  it('gives each block the full token set', () => {
    const blocks = css.split('\n')
    expect(blocks).toHaveLength(PALETTES.length * 2 + 1)
    for (const block of blocks) {
      for (const token of ['--page:', '--background:', '--foreground:', '--primary:', '--border:', '--glow-1:', '--card-a:']) {
        expect(block).toContain(token)
      }
    }
  })

  it('writes colours as HSL triplets the Tailwind tokens can use', () => {
    expect(css).toMatch(/--primary:\d+ \d+% \d+%/)
  })

  it('contains nothing that could break out of a style element', () => {
    expect(css).not.toMatch(/[<>]/)
  })
})
