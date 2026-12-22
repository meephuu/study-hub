import { describe, expect, it } from 'vitest'
import { chapterInk, chapterVars, mixHex, palette, subjectCss, themeCss } from './themes'

describe('mixHex', () => {
  it('returns the endpoints at t = 0 and t = 1', () => {
    expect(mixHex('#000000', '#ffffff', 0)).toBe('#000000')
    expect(mixHex('#000000', '#ffffff', 1)).toBe('#ffffff')
  })
  it('mixes per channel and accepts 3-digit hex', () => {
    expect(mixHex('#000', '#fff', 0.5)).toBe('#808080')
  })
})

describe('palette', () => {
  it('uses the Highlighted Sheet base by default, with a black dark desk', () => {
    expect(palette({}, 'light')['--desk']).toBe('#f6f6f3')
    expect(palette({}, 'dark')['--desk']).toBe('#000000')
  })
  it('emits the template names with the same values', () => {
    const p = palette({}, 'light')
    expect(p['--bg']).toBe(p['--desk'])
    expect(p['--surface']).toBe(p['--sheet'])
    expect(p['--surface-2']).toBe(p['--sheet-2'])
    expect(p['--border']).toBe(p['--line'])
  })
  it('only emits hex colours', () => {
    for (const scheme of ['light', 'dark'] as const)
      for (const v of Object.values(palette({}, scheme))) expect(v).toMatch(/^#[0-9a-f]{6}$/i)
  })
})

describe('themeCss / subjectCss', () => {
  it('has a light block on :root and a dark block', () => {
    const css = themeCss({})
    expect(css).toContain(':root,[data-theme=light]{')
    expect(css).toContain('[data-theme=dark]{')
  })
  it('scopes subject colours and uses the band colour as dark ink by default', () => {
    const css = subjectCss([{ id: 'toeic', colors: { band: '#ffe45c', name: '#a67c00', ink: '#7a5c00' } }])
    expect(css).toContain('[data-subject="toeic"]{--hl:#ffe45c;--name:#a67c00;--ink:#7a5c00;')
    expect(css).toMatch(/\[data-theme=dark\] \[data-subject="toeic"\][^{]*\{--hl:#ffe45c;--name:#ffe45c;--ink:#ffe45c;/)
  })
})

describe('chapter accents', () => {
  const pair = { band: '#e6f2a0', ink: '#59610f' }
  it('a pair uses the dark ink on white and the pastel in dark mode, and leaves the data blue alone', () => {
    expect(chapterVars(pair, 'light')).toMatchObject({ '--hl': pair.band, '--accent': pair.ink, '--ink': pair.ink })
    expect(chapterVars(pair, 'dark')).toMatchObject({ '--hl': pair.band, '--accent': pair.band })
    expect(chapterVars(pair, 'light')).not.toHaveProperty('--def')
    expect(chapterInk(pair)).toBe('light-dark(#59610f, #e6f2a0)')
  })
  it('a single hex still colours definitions too', () => {
    expect(chapterVars('#2f6fde', 'light')).toMatchObject({ '--accent': '#2f6fde', '--def': '#2f6fde' })
    expect(chapterInk('#2f6fde')).toBe('#2f6fde')
  })
})
