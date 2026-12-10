// MIT License - Copyright (c) fintonlabs.com

/**
 * The theme system: a palette (colour family) crossed with a mode (light or
 * dark). Every palette is written once here as a handful of colours per mode;
 * the full set of CSS variables is derived from them and emitted by
 * `themeCss()`, which the root layout inlines. `themeScript` applies the saved
 * choice to <html> before first paint.
 *
 * <html data-palette="sage" data-mode="dark" class="dark">
 *
 * The same attributes work on any element, which is how the theme previews in
 * Settings > Appearance render each palette for real.
 */

export type Mode = 'light' | 'dark'
export type ModePreference = Mode | 'system'
export type MotionPreference = 'full' | 'calm'

interface Tones {
  /** Solid colour behind everything. */
  page: string
  /** The glass tint for panels, menus and fields. */
  surface: string
  ink: string
  inkSoft: string
  accent: string
  /** Text on the accent colour. */
  accentInk: string
  /** Four colours for the drifting light behind the glass. */
  glow: [string, string, string, string]
}

export interface Palette {
  id: string
  name: string
  light: Tones
  dark: Tones
}

export const PALETTES: Palette[] = [
  {
    id: 'amber',
    name: 'Amber',
    light: { page: '#f1e9dd', surface: '#fffcf7', ink: '#1c1b19', inkSoft: '#5d5952', accent: '#9a4410', accentInk: '#fffaf2', glow: ['#eea45c', '#e08566', '#d2b56c', '#f0c99a'] },
    dark: { page: '#120f0c', surface: '#2b2520', ink: '#f3ede3', inkSoft: '#bfb6a8', accent: '#e9a461', accentInk: '#1c140b', glow: ['#a8501a', '#7a2f1c', '#806018', '#4a2c16'] },
  },
  {
    id: 'aurora',
    name: 'Aurora',
    light: { page: '#e8f2f0', surface: '#fbfefd', ink: '#13211f', inkSoft: '#4e625f', accent: '#0f766e', accentInk: '#f0fdfa', glow: ['#6fd9c1', '#b2a3f0', '#94cff0', '#c2efa9'] },
    dark: { page: '#060d10', surface: '#13222a', ink: '#e3f4f1', inkSoft: '#9bb8b3', accent: '#5eead4', accentInk: '#04201c', glow: ['#0f8a7f', '#5a2ea0', '#0e5a8a', '#2f7a33'] },
  },
  {
    id: 'harbour',
    name: 'Harbour',
    light: { page: '#e9eef4', surface: '#fbfcfe', ink: '#17202a', inkSoft: '#52606e', accent: '#1f5f8b', accentInk: '#f3f8fc', glow: ['#8fbde4', '#9fd4cf', '#b8bdee', '#d0e2f2'] },
    dark: { page: '#0a1017', surface: '#1b2633', ink: '#e8eef5', inkSoft: '#a2b1c1', accent: '#7ab8e0', accentInk: '#0a1724', glow: ['#1d5a8a', '#145e5a', '#3a347c', '#1e3a52'] },
  },
  {
    id: 'sage',
    name: 'Sage',
    light: { page: '#eaf0e7', surface: '#fbfdfa', ink: '#18201b', inkSoft: '#546158', accent: '#2f6b4f', accentInk: '#f4fbf6', glow: ['#94c8a2', '#c8dc94', '#78b8ab', '#d8e8c4'] },
    dark: { page: '#0c1310', surface: '#1f2a24', ink: '#e9f1eb', inkSoft: '#a6b8ac', accent: '#7cc4a0', accentInk: '#0c1a12', glow: ['#236a48', '#4a6a1f', '#1c5c56', '#2c4430'] },
  },
  {
    id: 'plum',
    name: 'Plum',
    light: { page: '#efe9f4', surface: '#fdfbfe', ink: '#201828', inkSoft: '#625670', accent: '#6b3fa0', accentInk: '#faf6ff', glow: ['#c49ee8', '#eaa0cf', '#a3acf0', '#e2cff2'] },
    dark: { page: '#0f0a15', surface: '#251c30', ink: '#efe8f6', inkSoft: '#b6a8c6', accent: '#c4a1f0', accentInk: '#1a0f29', glow: ['#5a2e92', '#82285f', '#33358a', '#35234a'] },
  },
  {
    id: 'rose',
    name: 'Rose',
    light: { page: '#f5eaec', surface: '#fffbfb', ink: '#2a1a1e', inkSoft: '#6e5459', accent: '#a33a5b', accentInk: '#fff5f8', glow: ['#eea0b4', '#f4bf9c', '#d8a0d0', '#f4d2d2'] },
    dark: { page: '#140b0e', surface: '#2e1d22', ink: '#f6e9ec', inkSoft: '#c6a9b0', accent: '#f29bb5', accentInk: '#2a0c16', glow: ['#8a2648', '#8a4622', '#66296c', '#42222a'] },
  },
  {
    id: 'ember',
    name: 'Ember',
    light: { page: '#f4e9e2', surface: '#fffaf7', ink: '#24160f', inkSoft: '#6b564b', accent: '#b4441c', accentInk: '#fff7f2', glow: ['#f49a70', '#f2c062', '#e88484', '#f6d0b8'] },
    dark: { page: '#130a06', surface: '#2e1c14', ink: '#f7ebe4', inkSoft: '#c8ada0', accent: '#ff9466', accentInk: '#2a0f04', glow: ['#9a3010', '#94620e', '#86202e', '#42231a'] },
  },
  {
    id: 'graphite',
    name: 'Graphite',
    light: { page: '#ebebea', surface: '#fcfcfc', ink: '#18181a', inkSoft: '#5b5b60', accent: '#2b2b2e', accentInk: '#fafafa', glow: ['#c8c8d0', '#e0d9d0', '#c2cad2', '#d8d8d8'] },
    dark: { page: '#0b0b0c', surface: '#1f1f22', ink: '#ededee', inkSoft: '#a5a5ab', accent: '#e6e6e8', accentInk: '#141416', glow: ['#3c3c48', '#48423a', '#34404a', '#2c2c30'] },
  },
]

export const DEFAULT_PALETTE = 'amber'
export const DEFAULT_MODE: ModePreference = 'dark'

/** How translucent each surface is. Higher is more solid. */
const ALPHA: Record<Mode, Record<string, number>> = {
  light: { background: 0.6, card: 0.56, popover: 0.8, muted: 0.6, secondary: 0.62, accent: 0.75, border: 0.13, input: 0.24 },
  dark: { background: 0.5, card: 0.44, popover: 0.74, muted: 0.55, secondary: 0.6, accent: 0.75, border: 0.14, input: 0.26 },
}

function rgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

function mix(a: string, b: string, amount: number): string {
  const [r1, g1, b1] = rgb(a)
  const [r2, g2, b2] = rgb(b)
  const c = (x: number, y: number) => Math.round(x + (y - x) * amount).toString(16).padStart(2, '0')
  return `#${c(r1, r2)}${c(g1, g2)}${c(b1, b2)}`
}

/** "#rrggbb" to the "H S% L%" triplet the Tailwind tokens expect. */
function hsl(hex: string): string {
  const [r, g, b] = rgb(hex).map(v => v / 255)
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const l = (max + min) / 2
  let h = 0
  let s = 0
  if (max !== min) {
    const d = max - min
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0)
    else if (max === g) h = (b - r) / d + 2
    else h = (r - g) / d + 4
    h *= 60
  }
  return `${Math.round(h)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`
}

function tokens(t: Tones, mode: Mode): Record<string, string> {
  const vars: Record<string, string> = {
    'page': t.page,
    'background': hsl(t.surface),
    'foreground': hsl(t.ink),
    'card': hsl(t.surface),
    'card-foreground': hsl(t.ink),
    'popover': hsl(t.surface),
    'popover-foreground': hsl(t.ink),
    'primary': hsl(t.accent),
    'primary-foreground': hsl(t.accentInk),
    'secondary': hsl(mix(t.surface, t.ink, 0.08)),
    'secondary-foreground': hsl(t.ink),
    'muted': hsl(mix(t.surface, t.ink, 0.06)),
    'muted-foreground': hsl(t.inkSoft),
    'accent': hsl(mix(t.surface, t.accent, mode === 'light' ? 0.12 : 0.16)),
    'accent-foreground': hsl(t.ink),
    'destructive': mode === 'light' ? '4 70% 42%' : '0 85% 70%',
    'destructive-foreground': mode === 'light' ? '0 0% 100%' : '0 40% 10%',
    'border': hsl(t.ink),
    'input': hsl(t.ink),
    'ring': hsl(t.accent),
    'glow-1': t.glow[0],
    'glow-2': t.glow[1],
    'glow-3': t.glow[2],
    'glow-4': t.glow[3],
    'glass-shine': mode === 'light' ? 'rgba(255, 255, 255, 0.75)' : 'rgba(255, 255, 255, 0.1)',
    'glass-lift': mode === 'light' ? 'rgba(40, 30, 20, 0.1)' : 'rgba(0, 0, 0, 0.35)',
    'glow-strength': mode === 'light' ? '0.85' : '0.75',
  }
  for (const [name, value] of Object.entries(ALPHA[mode])) vars[`${name}-a`] = String(value)
  return vars
}

function block(selector: string, vars: Record<string, string>, colorScheme: Mode): string {
  const body = Object.entries(vars).map(([k, v]) => `--${k}:${v}`).join(';')
  return `${selector}{${body};color-scheme:${colorScheme}}`
}

/** Every palette in both modes. The default also applies before any choice is made. */
export function themeCss(): string {
  const fallback = PALETTES.find(p => p.id === DEFAULT_PALETTE)!
  const out = [block(':root', tokens(fallback.dark, 'dark'), 'dark')]
  for (const p of PALETTES) {
    for (const mode of ['light', 'dark'] as const) {
      out.push(block(`[data-palette="${p.id}"][data-mode="${mode}"]`, tokens(p[mode], mode), mode))
    }
  }
  return out.join('\n')
}

/** The old single "theme" setting, mapped onto a palette and a mode. */
export const LEGACY_THEMES: Record<string, [string, ModePreference]> = {
  light: ['amber', 'light'],
  dark: ['amber', 'dark'],
  system: ['amber', 'system'],
  sepia: ['amber', 'light'],
  nord: ['harbour', 'dark'],
  dracula: ['plum', 'dark'],
  'solarized-dark': ['aurora', 'dark'],
  'solarized-light': ['sage', 'light'],
  ocean: ['harbour', 'dark'],
  forest: ['sage', 'dark'],
  rose: ['rose', 'dark'],
  midnight: ['plum', 'dark'],
}

export interface ThemeChoice {
  palette: string
  mode: ModePreference
  motion: MotionPreference
}

/**
 * Reads the saved choice and applies it to <html>. It runs twice: as an inline
 * script before first paint (serialised by `themeScript`) and from React. It
 * must therefore stay self-contained: no imports, no closures over module scope
 * apart from its arguments.
 */
function applySaved(ids: string[], legacy: Record<string, [string, string]>, fallbackPalette: string, fallbackMode: string) {
  var root = document.documentElement
  var store: Storage | null = null
  try { store = window.localStorage } catch (e) { store = null }
  var get = function (k: string) { try { return store ? store.getItem(k) : null } catch (e) { return null } }

  var palette = get('palette')
  var mode = get('mode')
  var old = get('theme')
  if ((!palette || !mode) && old && legacy[old]) {
    palette = palette || legacy[old][0]
    mode = mode || legacy[old][1]
  }
  if (!palette || ids.indexOf(palette) === -1) palette = fallbackPalette
  if (mode !== 'light' && mode !== 'dark' && mode !== 'system') mode = fallbackMode
  var resolved = mode === 'system'
    ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
    : mode

  root.setAttribute('data-palette', palette)
  root.setAttribute('data-mode', resolved)
  root.classList.toggle('dark', resolved === 'dark')
  root.setAttribute('data-motion', get('motion') === 'calm' ? 'calm' : 'full')

  var font = get('font')
  var face = (font === 'literata' || font === 'merriweather') ? 'literata' : (font === 'system' ? 'system' : 'grotesk')
  if (document.body) {
    document.body.classList.remove('font-grotesk', 'font-literata', 'font-system')
    document.body.classList.add('font-' + face)
  }
}

const IDS = PALETTES.map(p => p.id)

export const themeScript = `(function(){try{(${applySaved.toString()})(${JSON.stringify(IDS)},${JSON.stringify(LEGACY_THEMES)},${JSON.stringify(DEFAULT_PALETTE)},${JSON.stringify(DEFAULT_MODE)})}catch(e){}})();`

export function applyTheme() {
  applySaved(IDS, LEGACY_THEMES, DEFAULT_PALETTE, DEFAULT_MODE)
}

export function readChoice(): ThemeChoice {
  const get = (k: string) => {
    try { return window.localStorage.getItem(k) } catch { return null }
  }
  const root = document.documentElement
  const savedMode = get('mode')
  const legacyMode = LEGACY_THEMES[get('theme') ?? '']?.[1]
  return {
    palette: root.getAttribute('data-palette') || DEFAULT_PALETTE,
    mode: savedMode === 'light' || savedMode === 'dark' || savedMode === 'system'
      ? savedMode
      : legacyMode ?? DEFAULT_MODE,
    motion: root.getAttribute('data-motion') === 'calm' ? 'calm' : 'full',
  }
}

/** Saves one part of the choice and applies it. */
export function saveChoice(key: 'palette' | 'mode' | 'motion', value: string) {
  let stored = true
  try {
    window.localStorage.setItem(key, value)
  } catch {
    stored = false
  }
  applyTheme()
  if (stored) return

  // Private windows can refuse storage. Apply the choice to this page anyway.
  const root = document.documentElement
  if (key === 'palette') root.setAttribute('data-palette', value)
  if (key === 'motion') root.setAttribute('data-motion', value === 'calm' ? 'calm' : 'full')
  if (key === 'mode') {
    const dark = value === 'dark' || (value === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)
    root.setAttribute('data-mode', dark ? 'dark' : 'light')
    root.classList.toggle('dark', dark)
  }
}
