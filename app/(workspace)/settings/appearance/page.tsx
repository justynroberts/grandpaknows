'use client'

import { useState, useEffect } from 'react'
import { flushSync } from 'react-dom'
import { Moon, Sun, Monitor, Type, Maximize2, Check, Sparkles, Palette as PaletteIcon } from '@/components/icons'
import { cn } from '@/lib/utils'
import { PALETTES, readChoice, saveChoice, type ModePreference, type MotionPreference } from '@/lib/themes'

type Font = 'grotesk' | 'literata' | 'system'
type ContentWidth = 'narrow' | 'medium' | 'wide' | 'full'

const MODES: { value: ModePreference; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'System', icon: Monitor },
]

const MOTIONS: { value: MotionPreference; label: string; description: string }[] = [
  { value: 'full', label: 'Full', description: 'The background drifts and page headers move' },
  { value: 'calm', label: 'Calm', description: 'Everything holds still' },
]

const FONTS: { value: Font; label: string; className: string }[] = [
  { value: 'grotesk', label: 'Golos Text', className: 'font-grotesk' },
  { value: 'literata', label: 'Literata', className: 'font-literata' },
  { value: 'system', label: 'System', className: 'font-system' },
]

const WIDTHS: { value: ContentWidth; label: string; description: string }[] = [
  { value: 'narrow', label: 'Narrow', description: 'Best for focused reading' },
  { value: 'medium', label: 'Medium', description: 'Balanced layout (default)' },
  { value: 'wide', label: 'Wide', description: 'More space for tables' },
  { value: 'full', label: 'Full', description: 'Use all available width' },
]

type ViewTransitionDocument = Document & {
  startViewTransition?: (update: () => void) => { ready: Promise<void> }
}

/**
 * Applies a theme change as a circle of the new theme spreading out from the
 * control that was used. Falls back to an instant change where the browser has
 * no view transitions, or when motion is reduced or set to Calm.
 */
function sweep(event: React.MouseEvent<HTMLElement>, apply: () => void) {
  const doc = document as ViewTransitionDocument
  const still =
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
    document.documentElement.getAttribute('data-motion') === 'calm'
  if (!doc.startViewTransition || still) {
    apply()
    return
  }

  let x = event.clientX
  let y = event.clientY
  if (event.detail === 0) {
    // Keyboard: start from the middle of the control.
    const r = event.currentTarget.getBoundingClientRect()
    x = r.left + r.width / 2
    y = r.top + r.height / 2
  }
  const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y))

  const transition = doc.startViewTransition(() => flushSync(apply))
  transition.ready
    .then(() => {
      document.documentElement.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: 720, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)', pseudoElement: '::view-transition-new(root)' }
      )
    })
    .catch(() => {})
}

/** A small scene drawn in one palette: its light, a glass window and its accent. */
function PalettePreview({ palette, mode }: { palette: string; mode: 'light' | 'dark' }) {
  return (
    <div
      data-palette={palette}
      data-mode={mode}
      className="relative h-28 w-full overflow-hidden rounded-lg"
      style={{
        background: [
          'radial-gradient(60% 90% at 12% 10%, var(--glow-1), transparent 70%)',
          'radial-gradient(55% 80% at 92% 25%, var(--glow-2), transparent 70%)',
          'radial-gradient(70% 90% at 55% 115%, var(--glow-3), transparent 70%)',
          'var(--page)',
        ].join(','),
      }}
      aria-hidden="true"
    >
      <div
        className="absolute inset-x-4 top-4 bottom-0 flex overflow-hidden rounded-t-md border border-b-0"
        style={{
          background: 'hsl(var(--background) / var(--background-a))',
          borderColor: 'hsl(var(--border) / var(--border-a))',
          backdropFilter: 'blur(10px) saturate(1.5)',
          WebkitBackdropFilter: 'blur(10px) saturate(1.5)',
          boxShadow: 'inset 0 1px 0 0 var(--glass-shine)',
        }}
      >
        <div className="w-1/4 space-y-1.5 border-r p-2" style={{ borderColor: 'hsl(var(--border) / var(--border-a))' }}>
          <div className="h-1.5 w-3/4 rounded-sm" style={{ background: 'hsl(var(--foreground) / 0.5)' }} />
          <div className="h-1.5 w-1/2 rounded-sm" style={{ background: 'hsl(var(--muted-foreground) / 0.5)' }} />
          <div className="h-1.5 w-2/3 rounded-sm" style={{ background: 'hsl(var(--accent))' }} />
        </div>
        <div className="flex-1 space-y-1.5 p-2.5">
          <div className="h-2 w-1/2 rounded-sm" style={{ background: 'hsl(var(--foreground) / 0.75)' }} />
          <div className="h-1.5 w-11/12 rounded-sm" style={{ background: 'hsl(var(--muted-foreground) / 0.4)' }} />
          <div className="h-1.5 w-4/5 rounded-sm" style={{ background: 'hsl(var(--muted-foreground) / 0.4)' }} />
          <div className="mt-2 h-3 w-10 rounded-sm" style={{ background: 'hsl(var(--primary))' }} />
        </div>
      </div>
    </div>
  )
}

export default function AppearancePage() {
  const [palette, setPalette] = useState('amber')
  const [mode, setMode] = useState<ModePreference>('dark')
  const [resolved, setResolved] = useState<'light' | 'dark'>('dark')
  const [motion, setMotion] = useState<MotionPreference>('full')
  const [font, setFont] = useState<Font>('grotesk')
  const [contentWidth, setContentWidth] = useState<ContentWidth>('medium')

  const syncResolved = () =>
    setResolved(document.documentElement.getAttribute('data-mode') === 'light' ? 'light' : 'dark')

  useEffect(() => {
    const choice = readChoice()
    setPalette(choice.palette)
    setMode(choice.mode)
    setMotion(choice.motion)
    syncResolved()

    // Follow the system while the mode is System.
    const observer = new MutationObserver(syncResolved)
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-mode'] })

    try {
      const savedFont = localStorage.getItem('font')
      setFont(savedFont === 'literata' || savedFont === 'merriweather' ? 'literata' : savedFont === 'system' ? 'system' : 'grotesk')
      const savedWidth = localStorage.getItem('contentWidth') as ContentWidth | null
      if (savedWidth && WIDTHS.some(w => w.value === savedWidth)) setContentWidth(savedWidth)
    } catch {
      // Storage refused: keep the defaults.
    }
    return () => observer.disconnect()
  }, [])

  function choosePalette(e: React.MouseEvent<HTMLElement>, value: string) {
    if (value === palette) return
    sweep(e, () => {
      setPalette(value)
      saveChoice('palette', value)
    })
  }

  function chooseMode(e: React.MouseEvent<HTMLElement>, value: ModePreference) {
    if (value === mode) return
    sweep(e, () => {
      setMode(value)
      saveChoice('mode', value)
      syncResolved()
    })
  }

  function chooseMotion(value: MotionPreference) {
    setMotion(value)
    saveChoice('motion', value)
  }

  function chooseFont(value: Font) {
    setFont(value)
    try {
      localStorage.setItem('font', value)
    } catch {
      // Applies to this page only.
    }
    document.body.classList.remove('font-grotesk', 'font-literata', 'font-system')
    document.body.classList.add(`font-${value}`)
  }

  function chooseWidth(value: ContentWidth) {
    setContentWidth(value)
    try {
      localStorage.setItem('contentWidth', value)
    } catch {
      // Applies to this page only.
    }
    window.dispatchEvent(new CustomEvent('contentWidthChange', { detail: value }))
  }

  const optionClass = (selected: boolean) =>
    cn(
      'gk-spot h-auto rounded-xl border bg-card/60 text-left transition-[border-color,box-shadow] duration-150',
      selected ? 'border-primary shadow-[0_0_0_1px_hsl(var(--primary))]' : 'hover:border-primary/40'
    )

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-8 py-10 sm:py-12">
      <h1 className="text-3xl font-bold mb-2">Appearance</h1>
      <p className="text-muted-foreground mb-10">Pick a theme, light or dark, and how much moves.</p>

      <section>
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <h2 className="flex items-center gap-2 text-lg font-medium">
            <PaletteIcon className="h-5 w-5 text-muted-foreground" />
            Theme
          </h2>
          <div role="radiogroup" aria-label="Mode" className="inline-flex rounded-lg border bg-card/60 p-1">
            {MODES.map(({ value, label, icon: Icon }) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={mode === value}
                onClick={(e) => chooseMode(e, value)}
                className={cn(
                  'flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm transition-colors duration-150',
                  mode === value ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground hover:bg-accent'
                )}
              >
                <Icon className="h-4 w-4" />
                {label}
              </button>
            ))}
          </div>
        </div>

        <div role="radiogroup" aria-label="Theme" className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {PALETTES.map(p => (
            <button
              key={p.id}
              type="button"
              role="radio"
              aria-checked={palette === p.id}
              onClick={(e) => choosePalette(e, p.id)}
              className={cn(optionClass(palette === p.id), 'p-2 flex flex-col gap-2')}
              data-testid={`palette-${p.id}`}
            >
              <PalettePreview palette={p.id} mode={resolved} />
              <span className="flex w-full items-center justify-between px-1 pb-0.5 text-sm font-medium">
                {p.name}
                {palette === p.id && <Check className="h-4 w-4 text-primary" />}
              </span>
            </button>
          ))}
        </div>
      </section>

      <section className="mt-12">
        <h2 className="flex items-center gap-2 text-lg font-medium mb-4">
          <Sparkles className="h-5 w-5 text-muted-foreground" />
          Motion
        </h2>
        <div role="radiogroup" aria-label="Motion" className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {MOTIONS.map(({ value, label, description }) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={motion === value}
              onClick={() => chooseMotion(value)}
              className={cn(optionClass(motion === value), 'px-4 py-3 flex items-center justify-between gap-3')}
            >
              <span>
                <span className="block text-sm font-medium">{label}</span>
                <span className="block text-xs text-muted-foreground">{description}</span>
              </span>
              {motion === value && <Check className="h-4 w-4 text-primary flex-shrink-0" />}
            </button>
          ))}
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          If your system asks for reduced motion, Grandpa Knows holds still whatever you choose here.
        </p>
      </section>

      <section className="mt-12">
        <h2 className="flex items-center gap-2 text-lg font-medium mb-4">
          <Type className="h-5 w-5 text-muted-foreground" />
          Font
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {FONTS.map(({ value, label, className }) => (
            <button
              key={value}
              type="button"
              onClick={() => chooseFont(value)}
              aria-pressed={font === value}
              className={cn(optionClass(font === value), 'px-4 py-3 flex flex-col items-start gap-1')}
            >
              <span className="flex w-full items-center justify-between text-sm font-medium">
                {label}
                {font === value && <Check className="h-4 w-4 text-primary" />}
              </span>
              <span className={cn('text-xs text-muted-foreground truncate w-full', className)}>
                The quick brown fox jumps over the lazy dog
              </span>
            </button>
          ))}
        </div>
      </section>

      <section className="mt-12">
        <h2 className="flex items-center gap-2 text-lg font-medium mb-4">
          <Maximize2 className="h-5 w-5 text-muted-foreground" />
          Content width
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {WIDTHS.map(({ value, label, description }) => (
            <button
              key={value}
              type="button"
              onClick={() => chooseWidth(value)}
              aria-pressed={contentWidth === value}
              className={cn(optionClass(contentWidth === value), 'px-4 py-3 flex flex-col items-start gap-1')}
            >
              <span className="flex w-full items-center justify-between text-sm font-medium">
                {label}
                {contentWidth === value && <Check className="h-4 w-4 text-primary" />}
              </span>
              <span className="text-xs text-muted-foreground">{description}</span>
            </button>
          ))}
        </div>
      </section>
    </div>
  )
}
