'use client'

import { useState, useEffect } from 'react'
import { flushSync } from 'react-dom'
import {
  Moon, Sun, Monitor, Type, Maximize2, Check, Sparkles, Waves, Activity, RotateCcw, Palette as PaletteIcon,
} from '@/components/icons'
import { cn } from '@/lib/utils'
import {
  PALETTES, TEXT_FONTS, MONO_FONTS, DEFAULT_LOOK,
  readChoice, saveChoice, readLook, saveLook, resetLook,
  type FontOption, type Look, type ModePreference, type MotionPreference,
} from '@/lib/themes'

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

function Section({ icon: Icon, title, children, aside }: {
  icon: React.ComponentType<{ className?: string }>
  title: string
  children: React.ReactNode
  aside?: React.ReactNode
}) {
  return (
    <section className="mt-12 first:mt-0">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
        <h2 className="flex items-center gap-2 text-lg font-medium">
          <Icon className="h-5 w-5 text-muted-foreground" />
          {title}
        </h2>
        {aside}
      </div>
      {children}
    </section>
  )
}

/** A row of mutually exclusive choices. */
function Segmented<T extends string>({ label, value, options, onChange }: {
  label: string
  value: T
  options: { value: T; label: string; icon?: React.ComponentType<{ className?: string }> }[]
  onChange: (value: T, e: React.MouseEvent<HTMLElement>) => void
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex flex-wrap rounded-lg border bg-card/60 p-1">
      {options.map(({ value: v, label: l, icon: Icon }) => (
        <button
          key={v}
          type="button"
          role="radio"
          aria-checked={value === v}
          onClick={(e) => onChange(v, e)}
          className={cn(
            'flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm transition-colors duration-150',
            value === v ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground hover:bg-accent'
          )}
        >
          {Icon && <Icon className="h-4 w-4" />}
          {l}
        </button>
      ))}
    </div>
  )
}

/** A labelled setting row: name and hint on the left, the control on the right. */
function Row({ label, hint, htmlFor, children }: { label: string; hint?: string; htmlFor?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6 border-b last:border-b-0">
      <div className="min-w-0">
        <label htmlFor={htmlFor} className="block text-sm font-medium">{label}</label>
        {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      </div>
      <div className="flex-shrink-0">{children}</div>
    </div>
  )
}

function Slider({ id, value, min, max, step = 1, unit, onChange }: {
  id: string
  value: number
  min: number
  max: number
  step?: number
  unit: string
  onChange: (value: number) => void
}) {
  return (
    <div className="flex items-center gap-3">
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-48 sm:w-56 accent-[hsl(var(--primary))]"
      />
      <span className="w-14 text-right font-mono text-xs tabular-nums text-muted-foreground">
        {value > 0 && unit === 'pt' ? '+' : ''}{value}{unit === 'pt' ? '' : unit}
      </span>
    </div>
  )
}

function Toggle({ id, checked, onChange }: { id: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative inline-flex h-6 w-11 items-center rounded-full border transition-colors duration-150',
        checked ? 'bg-primary border-primary' : 'bg-muted'
      )}
    >
      <span
        className={cn(
          'inline-block h-4 w-4 rounded-full bg-background shadow transition-transform duration-150',
          checked ? 'translate-x-6' : 'translate-x-1'
        )}
        style={{ backgroundColor: checked ? 'hsl(var(--primary-foreground))' : 'hsl(var(--foreground) / 0.6)' }}
      />
    </button>
  )
}

/** A grid of typefaces, each named in its own face. */
function FontGrid({ label, fonts, value, sample, onChange }: {
  label: string
  fonts: FontOption[]
  value: string
  sample: string
  onChange: (id: string) => void
}) {
  return (
    <div role="radiogroup" aria-label={label} className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
      {fonts.map(f => (
        <button
          key={f.id}
          type="button"
          role="radio"
          aria-checked={value === f.id}
          onClick={() => onChange(f.id)}
          className={cn(
            'gk-spot rounded-lg border bg-card/60 px-3 py-2.5 text-left transition-[border-color,box-shadow] duration-150',
            value === f.id ? 'border-primary shadow-[0_0_0_1px_hsl(var(--primary))]' : 'hover:border-primary/40'
          )}
        >
          <span className="flex items-center justify-between gap-2">
            <span className="truncate text-[15px]" style={{ fontFamily: f.stack }}>{f.name}</span>
            {value === f.id && <Check className="h-4 w-4 flex-shrink-0 text-primary" />}
          </span>
          <span className="mt-0.5 block truncate text-xs text-muted-foreground" style={{ fontFamily: f.stack }}>
            {sample}
          </span>
        </button>
      ))}
    </div>
  )
}

export default function AppearancePage() {
  const [palette, setPalette] = useState('amber')
  const [mode, setMode] = useState<ModePreference>('dark')
  const [resolved, setResolved] = useState<'light' | 'dark'>('dark')
  const [motion, setMotion] = useState<MotionPreference>('full')
  const [look, setLook] = useState<Look>(DEFAULT_LOOK)
  const [contentWidth, setContentWidth] = useState<ContentWidth>('medium')

  const syncResolved = () =>
    setResolved(document.documentElement.getAttribute('data-mode') === 'light' ? 'light' : 'dark')

  useEffect(() => {
    const choice = readChoice()
    setPalette(choice.palette)
    setMode(choice.mode)
    setMotion(choice.motion)
    setLook(readLook())
    syncResolved()

    // Follow the system while the mode is System.
    const observer = new MutationObserver(syncResolved)
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-mode'] })

    try {
      const savedWidth = localStorage.getItem('contentWidth') as ContentWidth | null
      if (savedWidth && WIDTHS.some(w => w.value === savedWidth)) setContentWidth(savedWidth)
    } catch {
      // Storage refused: keep the default.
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

  function chooseMode(value: ModePreference, e: React.MouseEvent<HTMLElement>) {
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

  /** Changes the look. Background colour changes sweep in like a theme change. */
  function change(patch: Partial<Look>, e?: React.MouseEvent<HTMLElement>) {
    const apply = () => setLook(saveLook(patch))
    if (e) sweep(e, apply)
    else apply()
  }

  function reset(e: React.MouseEvent<HTMLElement>) {
    sweep(e, () => setLook(resetLook()))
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

  const panel = 'rounded-xl border bg-card/60 px-4'

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-8 py-10 sm:py-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold mb-2">Appearance</h1>
          <p className="text-muted-foreground">Theme, background, glass, type and motion. Changes apply as you make them.</p>
        </div>
        <button
          type="button"
          onClick={reset}
          className="flex items-center gap-1.5 rounded-lg border bg-card/60 px-3 py-1.5 text-sm text-muted-foreground hover:text-foreground hover:border-primary/40 transition-colors"
        >
          <RotateCcw className="h-4 w-4" />
          Reset look
        </button>
      </div>

      <Section
        icon={PaletteIcon}
        title="Theme"
        aside={<Segmented label="Mode" value={mode} options={MODES} onChange={chooseMode} />}
      >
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
      </Section>

      <Section icon={Waves} title="Background">
        <div className={panel}>
          <Row label="Style" hint="Soft glows, aurora curtains, or a plain colour">
            <Segmented
              label="Background style"
              value={look.backdrop}
              options={[{ value: 'glow', label: 'Glow' }, { value: 'aurora', label: 'Aurora' }, { value: 'plain', label: 'Plain' }]}
              onChange={(v, e) => change({ backdrop: v }, e)}
            />
          </Row>
          <Row label="Colours" hint="Take the light from the theme, or a full spectrum">
            <Segmented
              label="Background colours"
              value={look.lights}
              options={[{ value: 'theme', label: 'Theme' }, { value: 'multi', label: 'Multicolour' }]}
              onChange={(v, e) => change({ lights: v }, e)}
            />
          </Row>
          <Row label="Intensity" htmlFor="light-strength" hint="How strongly the light shows through">
            <Slider id="light-strength" value={look.lightStrength} min={0} max={150} step={5} unit="%" onChange={v => change({ lightStrength: v })} />
          </Row>
          <Row label="Grain" htmlFor="grain" hint="A fine texture that stops large areas banding">
            <Toggle id="grain" checked={look.grain} onChange={v => change({ grain: v })} />
          </Row>
        </div>
      </Section>

      <Section icon={Sparkles} title="Glass">
        <div className={panel}>
          <Row label="Blur" htmlFor="glass-blur" hint="How much the glass softens what is behind it">
            <Slider id="glass-blur" value={look.glassBlur} min={0} max={40} unit="px" onChange={v => change({ glassBlur: v })} />
          </Row>
          <Row label="Transparency" htmlFor="glass-tint" hint="Lower is clearer, higher is more solid">
            <Slider id="glass-tint" value={look.glassTint} min={-30} max={30} unit="pt" onChange={v => change({ glassTint: v })} />
          </Row>
          <Row label="Edges" hint="The hairline of light around panels and menus">
            <Segmented
              label="Glass edges"
              value={look.edge}
              options={[{ value: 'none', label: 'None' }, { value: 'light', label: 'Light' }, { value: 'prism', label: 'Prism' }]}
              onChange={v => change({ edge: v })}
            />
          </Row>
          <Row label="Sheen" htmlFor="sheen" hint="A faint reflection across the large panels">
            <Toggle id="sheen" checked={look.sheen} onChange={v => change({ sheen: v })} />
          </Row>
        </div>
      </Section>

      <Section icon={Type} title="Fonts">
        <h3 className="text-sm font-medium mb-2">Interface</h3>
        <FontGrid label="Interface font" fonts={TEXT_FONTS} value={look.uiFont} sample="Search, Settings, Trash" onChange={id => change({ uiFont: id })} />
        <h3 className="text-sm font-medium mt-6 mb-2">Writing</h3>
        <FontGrid label="Writing font" fonts={TEXT_FONTS} value={look.writingFont} sample="The spare keys are in the blue tin" onChange={id => change({ writingFont: id })} />
        <h3 className="text-sm font-medium mt-6 mb-2">Code and data</h3>
        <FontGrid label="Code font" fonts={MONO_FONTS} value={look.monoFont} sample="oven: 200C  time: 40m" onChange={id => change({ monoFont: id })} />
      </Section>

      <Section icon={Maximize2} title="Layout">
        <div className={cn(panel, 'mb-4')}>
          <Row label="Text size" htmlFor="text-size" hint="Scales the whole interface">
            <Slider id="text-size" value={look.textSize} min={14} max={19} unit="px" onChange={v => change({ textSize: v })} />
          </Row>
          <Row label="Corners">
            <Segmented
              label="Corners"
              value={look.corners}
              options={[{ value: 'sharp', label: 'Sharp' }, { value: 'soft', label: 'Soft' }, { value: 'round', label: 'Round' }]}
              onChange={v => change({ corners: v })}
            />
          </Row>
        </div>
        <h3 className="text-sm font-medium mb-2">Content width</h3>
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
      </Section>

      <Section icon={Activity} title="Motion">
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
      </Section>
    </div>
  )
}
