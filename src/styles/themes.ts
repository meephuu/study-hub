/**
 * Colour themes. Every colour is a CSS custom property (--desk, --sheet, --accent, …) that every
 * component and canvas widget reads, so changing them here recolours the whole hub.
 *
 * Ported from exam-summary-template `src/styles/themes.ts` (see docs/TEMPLATE-NOTES.md, "Port log").
 * Kept: accent presets, bases, overrides, hex-only colours, mixHex, applyChapterAccent. (The generated favicon became public/favicon.svg.)
 * Changed: Highlighted Sheet neutrals (desk / sheet / line) as the default base; light + dark are both
 * emitted and picked at runtime by `<html data-theme>`; per-subject colour sets (--hl, --name, --ink).
 * The template's names (--bg, --surface, --surface-2, --border) are still emitted with the same values,
 * so ported components and canvas widgets work unchanged.
 *
 * All colours must be hex (#rrggbb), because canvas widgets mix them with alpha via `withAlpha()`.
 */

export type Hex = `#${string}`
export type Scheme = 'light' | 'dark'
export type ThemeMode = 'auto' | 'light' | 'dark'

/** Every colour variable the hub uses. */
export type ColorVar =
  // hub neutrals
  | '--desk' | '--sheet' | '--sheet-2' | '--text' | '--muted' | '--line' | '--line-strong'
  | '--btn' | '--btn-text'
  // template names (same values as desk / sheet / sheet-2 / line)
  | '--bg' | '--surface' | '--surface-2' | '--border'
  // app accent (focus ring, selection; replaced by the subject ink inside a subject)
  | '--accent' | '--accent-soft'
  // callout boxes
  | '--def' | '--def-soft' | '--ex' | '--ex-soft' | '--warn' | '--warn-soft' | '--tip' | '--tip-soft'
  // answer / plan states
  | '--ok' | '--ok-soft' | '--bad' | '--bad-soft' | '--slip' | '--slip-soft'
export type Palette = Record<ColorVar, Hex>

/* ---------------- accent presets (light / dark pairs) ---------------- */

export const ACCENTS = {
  /** the hub default: near-black ink (Highlighted Sheet) */
  ink: { light: '#1a1a1a', dark: '#ececea' },
  indigo: { light: '#3451c7', dark: '#8ea2ff' },
  blue: { light: '#1f6fd1', dark: '#7cb6ff' },
  teal: { light: '#0f7f7a', dark: '#5fd4cb' },
  emerald: { light: '#1f8a4c', dark: '#6fd394' },
  rose: { light: '#c2335b', dark: '#ff8fae' },
  orange: { light: '#c4520e', dark: '#ff9d5c' },
  violet: { light: '#7a3fc4', dark: '#c3a0ff' },
  pink: { light: '#b8327e', dark: '#f59ad0' },
  slate: { light: '#3d4a5c', dark: '#b4c0d0' },
} satisfies Record<string, { light: Hex; dark: Hex }>

export type AccentPreset = keyof typeof ACCENTS

/* ---------------- background bases ---------------- */

type Neutrals = Pick<Palette, '--desk' | '--sheet' | '--sheet-2' | '--text' | '--muted' | '--line' | '--line-strong'>

const n = (desk: Hex, sheet: Hex, sheet2: Hex, text: Hex, muted: Hex, line: Hex): Neutrals => ({
  '--desk': desk, '--sheet': sheet, '--sheet-2': sheet2, '--text': text, '--muted': muted, '--line': line, '--line-strong': text,
})

export const BASES = {
  /** Highlighted Sheet: off-white desk, white sheets; dark = black desk (the hub default) */
  sheet: {
    light: n('#f6f6f3', '#ffffff', '#f1f1ec', '#1a1a1a', '#66665f', '#e2e2dc'),
    dark: n('#000000', '#101010', '#181818', '#ececea', '#a3a39c', '#262624'),
  },
  /** cream paper (the original CEM II look) */
  warm: {
    light: n('#f8f7f3', '#ffffff', '#f1efe9', '#1d2026', '#5d6470', '#e4e0d6'),
    dark: n('#000000', '#131418', '#1b1d22', '#e7e8ea', '#a3a9b4', '#262930'),
  },
  /** blue-grey */
  cool: {
    light: n('#f4f6fa', '#ffffff', '#eaeef5', '#1a1f2b', '#5a6478', '#dde3ee'),
    dark: n('#000000', '#12151d', '#1a1e28', '#e5e8ef', '#a0a8b8', '#252a36'),
  },
  /** plain grey */
  neutral: {
    light: n('#f6f6f6', '#ffffff', '#eeeeee', '#1e1e1e', '#5f5f5f', '#e0e0e0'),
    dark: n('#000000', '#141414', '#1c1c1c', '#e8e8e8', '#a6a6a6', '#2a2a2a'),
  },
} satisfies Record<string, { light: Neutrals; dark: Neutrals }>

export type BasePreset = keyof typeof BASES

/* ---------------- callouts + states (from the approved mockup) ---------------- */

const FIXED = {
  light: {
    '--def': '#3451c7', '--def-soft': '#eef1fb', '--ex': '#1b7040', '--ex-soft': '#eaf6ee',
    '--warn': '#a4460b', '--warn-soft': '#fdf0e6', '--tip': '#1a5fb8', '--tip-soft': '#eaf2fc',
    '--ok': '#1f7a45', '--ok-soft': '#e7f4ec', '--bad': '#b4261f', '--bad-soft': '#fbeae8', '--slip': '#a8390a', '--slip-soft': '#fdf0e7',
  },
  dark: {
    '--def': '#8ea2ff', '--def-soft': '#12162a', '--ex': '#6fd394', '--ex-soft': '#10201a',
    '--warn': '#ff9d5c', '--warn-soft': '#26180f', '--tip': '#7cb6ff', '--tip-soft': '#0c1726',
    '--ok': '#6fd394', '--ok-soft': '#0f2318', '--bad': '#ff8a80', '--bad-soft': '#2a1210', '--slip': '#ff9d5c', '--slip-soft': '#2a1709',
  },
} satisfies Record<Scheme, Partial<Palette>>

/* ---------------- config type ---------------- */

export interface ThemeConfig {
  /** a preset name from ACCENTS, or your own pair of colours. Default 'ink' */
  accent?: AccentPreset | { light: Hex; dark: Hex }
  /** background / text greys. Default 'sheet' */
  base?: BasePreset
  /** override any single colour, e.g. { light: { '--warn': '#d00000' } } */
  overrides?: { light?: Partial<Palette>; dark?: Partial<Palette> }
}

/** A subject's colour set (from its subject.config.ts). */
export interface SubjectColors {
  /** light highlighter band: index tabs, sidebar marks, bold-term band */
  band: Hex
  /** the subject name on white, bold large text (≥ 3:1) */
  name: Hex
  /** text-safe ink on white (≥ 4.5:1): chapter numbers, reading bar, active markers */
  ink: Hex
  /** ink (and name) in dark mode; defaults to the band colour */
  inkDark?: Hex
}

/* ---------------- building the palette ---------------- */

/** a·(1−t) + b·t, per RGB channel */
export function mixHex(a: string, b: string, t: number): Hex {
  const p = (h: string) => {
    let s = h.replace('#', '')
    if (s.length === 3) s = s.split('').map((c) => c + c).join('')
    const v = parseInt(s, 16)
    return [(v >> 16) & 255, (v >> 8) & 255, v & 255]
  }
  const [x, y] = [p(a), p(b)]
  return `#${x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('')}`
}

export function palette(cfg: ThemeConfig, scheme: Scheme): Palette {
  const base = BASES[cfg.base ?? 'sheet'][scheme]
  const accent = cfg.accent ?? 'ink'
  const acc = typeof accent === 'string' ? ACCENTS[accent][scheme] : accent[scheme]
  return {
    ...base,
    '--bg': base['--desk'],
    '--surface': base['--sheet'],
    '--surface-2': base['--sheet-2'],
    '--border': base['--line'],
    '--btn': base['--text'],
    '--btn-text': scheme === 'light' ? '#fbfbf9' : '#000000',
    '--accent': acc,
    '--accent-soft': mixHex(base['--sheet'], acc, scheme === 'light' ? 0.08 : 0.16),
    ...FIXED[scheme],
    ...cfg.overrides?.[scheme],
  }
}

const SHADOW: Record<Scheme, string> = {
  light: '0 1px 2px rgba(26,26,20,.06),0 6px 18px -6px rgba(26,26,20,.14)',
  dark: '0 1px 2px rgba(0,0,0,.6),0 8px 24px -8px rgba(0,0,0,.8)',
}

const block = (sel: string, p: Palette, scheme: Scheme) => {
  const isLight = scheme === 'light'
  const thumb = isLight ? '26, 26, 26' : '236, 236, 234'
  const vars = Object.entries(p).map(([k, v]) => `${k}:${v};`).join('')
  return (
    `${sel}{color-scheme:${scheme};${vars}--shadow:${SHADOW[scheme]};--band-alpha:${isLight ? 1 : 0.42};--mark-alpha:${isLight ? '100%' : '32%'};--bold-alpha:${isLight ? '80%' : '42%'};` +
    `--scroll-thumb:rgba(${thumb},${isLight ? 0.22 : 0.18});--scroll-thumb-hover:rgba(${thumb},${isLight ? 0.4 : 0.34});}`
  )
}

/** CSS text for the theme: light on :root, dark under [data-theme=dark]. */
export function themeCss(cfg: ThemeConfig): string {
  return block(':root,[data-theme=light]', palette(cfg, 'light'), 'light') + block('[data-theme=dark]', palette(cfg, 'dark'), 'dark')
}

/**
 * CSS for each subject's colour set, scoped to `[data-subject=<id>]`. Inside a subject the app
 * accent becomes the subject ink, so ported components (TOC, section numbers, quiz) take its colour.
 */
export function subjectCss(subjects: { id: string; colors: SubjectColors }[]): string {
  const light = palette({}, 'light')['--sheet']
  const dark = palette({}, 'dark')['--sheet']
  return subjects
    .map(({ id, colors: c }) => {
      const inkDark = c.inkDark ?? c.band
      const l = `--hl:${c.band};--name:${c.name};--ink:${c.ink};--accent:${c.ink};--accent-soft:${mixHex(light, c.band, 0.22)};`
      const d = `--hl:${c.band};--name:${inkDark};--ink:${inkDark};--accent:${inkDark};--accent-soft:${mixHex(dark, inkDark, 0.16)};`
      return `[data-subject="${id}"]{${l}}[data-theme=dark] [data-subject="${id}"],[data-theme=dark][data-subject="${id}"]{${d}}`
    })
    .join('')
}

/** Inject the theme into <head> (runs once, before React renders, so there's no colour flash). */
export function applyTheme(cfg: ThemeConfig, subjects: { id: string; colors: SubjectColors }[] = []) {
  const el = document.getElementById('site-theme') ?? document.head.appendChild(document.createElement('style'))
  el.id = 'site-theme'
  el.textContent = themeCss(cfg) + subjectCss(subjects)
  // the app icon (a graduation cap) is the static file public/favicon.svg, linked in index.html
}

/* ---------------- light / dark at runtime ---------------- */

let mq: MediaQueryList | null = null
const onOsChange = () => setScheme(mq?.matches ? 'dark' : 'light')

function setScheme(s: Scheme) {
  document.documentElement.dataset.theme = s
  if (currentAccent) reapplyChapterAccent()
  // canvases and per-chapter colours read the new values
  window.dispatchEvent(new Event('themechange'))
}

/** Apply a theme mode: 'light' (default), 'dark', or 'auto' (follow the OS). */
export function applyThemeMode(mode: ThemeMode) {
  mq?.removeEventListener('change', onOsChange)
  mq = null
  if (mode === 'auto') {
    mq = window.matchMedia('(prefers-color-scheme: dark)')
    mq.addEventListener('change', onOsChange)
    setScheme(mq.matches ? 'dark' : 'light')
  } else {
    setScheme(mode)
  }
}

export const currentScheme = (): Scheme => (document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light')

/* ---------------- per-chapter accent ---------------- */

/**
 * A chapter's own colour. Either one hex (used as is, <Def> boxes follow it: Dis-Sys fix), or a pair:
 * a pastel `band` for the highlighter and dark mode, and a dark `ink` of the same hue for text on white (≥ 4.5:1).
 * A pair leaves --def alone, because widgets draw data with it next to the accent.
 */
export type ChapterAccent = string | { band: string; ink: string }

/** the variables a chapter accent sets, for one scheme */
export function chapterVars(accent: ChapterAccent, scheme: Scheme, sheet = BASES.sheet[scheme]['--sheet'] as string): Record<string, string> {
  if (typeof accent === 'string')
    return { '--accent': accent, '--ink': accent, '--accent-soft': mixHex(sheet, accent, 0.14), '--def': accent, '--def-soft': mixHex(sheet, accent, 0.1) }
  const ink = scheme === 'dark' ? accent.band : accent.ink
  return { '--hl': accent.band, '--name': ink, '--accent': ink, '--ink': ink, '--accent-soft': mixHex(sheet, accent.band, scheme === 'dark' ? 0.16 : 0.22) }
}

/** the chapter's text colour as one CSS value that follows light / dark (chapter lists) */
export const chapterInk = (accent: ChapterAccent) => (typeof accent === 'string' ? accent : `light-dark(${accent.ink}, ${accent.band})`)

let currentAccent: ChapterAccent | undefined
const ACCENT_VARS = ['--accent', '--accent-soft', '--ink', '--name', '--hl', '--def', '--def-soft']

function reapplyChapterAccent() {
  const st = document.documentElement.style
  for (const v of ACCENT_VARS) st.removeProperty(v)
  if (!currentAccent) return
  const sheet = getComputedStyle(document.documentElement).getPropertyValue('--sheet').trim() || '#ffffff'
  for (const [k, v] of Object.entries(chapterVars(currentAccent, currentScheme(), sheet))) st.setProperty(k, v)
}

/** Colour the page with a chapter's accent. Undefined → back to the subject colours. */
export function applyChapterAccent(accent?: ChapterAccent) {
  if (accent === currentAccent) return
  currentAccent = accent
  reapplyChapterAccent()
}
