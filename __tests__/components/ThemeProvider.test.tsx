import React from 'react'
import { render, screen } from '@testing-library/react'
import { ThemeProvider, themeScript } from '@/components/ThemeProvider'
import { PALETTES, themeCss, LEGACY_THEMES, saveChoice, readLook, saveLook, resetLook, DEFAULT_LOOK } from '@/lib/themes'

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
    document.documentElement.removeAttribute('style')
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

  it('applies the default fonts, and maps a retired serif onto the writing face', () => {
    renderProvider()
    expect(root().style.getPropertyValue('--font-ui')).toContain('Golos Text')
    expect(root().style.getPropertyValue('--font-writing')).toContain('Golos Text')

    store = { font: 'merriweather' }
    renderProvider()
    expect(root().style.getPropertyValue('--font-writing')).toContain('Literata')
    expect(root().style.getPropertyValue('--font-ui')).toContain('Golos Text')
  })

  it('applies a saved look', () => {
    store = {
      look: JSON.stringify({
        uiFont: 'gantari', writingFont: 'petrona', monoFont: 'martian', textSize: 18, corners: 'round',
        backdrop: 'aurora', lights: 'multi', lightStrength: 50, grain: false, glassBlur: 8, glassTint: -20, edge: 'prism', sheen: false,
      }),
    }
    renderProvider()
    const r = root()
    expect(r.style.getPropertyValue('--font-ui')).toContain('Gantari')
    expect(r.style.getPropertyValue('--font-writing')).toContain('Petrona')
    expect(r.style.getPropertyValue('--font-mono')).toContain('Martian Mono')
    expect(r.style.fontSize).toBe('18px')
    expect(r.style.getPropertyValue('--pane-radius')).toBe('22px')
    expect(r.style.getPropertyValue('--glass-blur')).toBe('8px')
    expect(r.style.getPropertyValue('--tint-shift')).toBe('-0.2')
    expect(r.style.getPropertyValue('--light-strength')).toBe('0.5')
    expect(r.getAttribute('data-backdrop')).toBe('aurora')
    expect(r.getAttribute('data-lights')).toBe('multi')
    expect(r.getAttribute('data-edge')).toBe('prism')
    expect(r.getAttribute('data-sheen')).toBe('off')
    expect(r.getAttribute('data-grain')).toBe('off')
  })

  it('ignores bad look values field by field and clamps numbers', () => {
    store = { look: JSON.stringify({ uiFont: 'comic-sans', textSize: 99, glassBlur: -5, edge: 7, backdrop: 'aurora' }) }
    renderProvider()
    const look = readLook()
    expect(look.uiFont).toBe(DEFAULT_LOOK.uiFont)
    expect(look.textSize).toBe(19)
    expect(look.glassBlur).toBe(0)
    expect(look.edge).toBe(DEFAULT_LOOK.edge)
    expect(look.backdrop).toBe('aurora')
  })

  it('survives a look that is not JSON', () => {
    store = { look: '{not json' }
    renderProvider()
    expect(readLook()).toEqual(DEFAULT_LOOK)
  })

  it('saveLook merges, stores and applies; resetLook clears', () => {
    renderProvider()
    saveLook({ backdrop: 'plain' })
    saveLook({ edge: 'none' })
    expect(JSON.parse(store.look)).toMatchObject({ backdrop: 'plain', edge: 'none' })
    expect(root().getAttribute('data-backdrop')).toBe('plain')
    resetLook()
    expect(store.look).toBeUndefined()
    expect(root().getAttribute('data-backdrop')).toBe(DEFAULT_LOOK.backdrop)
    expect(root().getAttribute('data-edge')).toBe(DEFAULT_LOOK.edge)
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
    const blocks = css.split('\n').filter(b => !b.startsWith('html[data-lights'))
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
