/**
 * Where you were reading, per chapter. Ported from exam-summary-template src/lib/readingPosition.ts:
 * same algorithm (which block of the article was at the top + how far into it, so it survives a width
 * change). Changed: saved through the storage layer (`<subject>/summary`, keys pos:<chapter> and last)
 * instead of localStorage; a block that no longer exists means "start at the top" (DESIGN §5.1 edge case).
 */
import { store } from '@/lib/store'
import { KEYS, summaryNs } from './chapters'

export interface SavedPosition {
  /** index of the article's child block at the top of the screen */
  index: number
  /** px of that block already scrolled past */
  offset: number
  /** raw scrollY when saved (only used to skip tiny positions) */
  y: number
}

export const loadPosition = (subject: string, chapter: string) => store.get<SavedPosition>(summaryNs(subject), KEYS.pos(chapter))

export const savePosition = (subject: string, chapter: string, pos: SavedPosition) => store.set(summaryNs(subject), KEYS.pos(chapter), pos)

export const clearPosition = (subject: string, chapter: string) => {
  if (loadPosition(subject, chapter)) store.delete(summaryNs(subject), KEYS.pos(chapter))
}

export const setLastChapter = (subject: string, chapter: string) => {
  if (store.get(summaryNs(subject), KEYS.last) !== chapter) store.set(summaryNs(subject), KEYS.last, chapter)
}

/** Height of the sticky bars at the top (top bar + tablet section tabs; 0 on desktop, where they are hidden). */
function topInset(): number {
  let h = 0
  document.querySelectorAll<HTMLElement>('[data-topbar]').forEach((bar) => {
    if (getComputedStyle(bar).display !== 'none') h += bar.offsetHeight
  })
  return h
}

/** Describe the current scroll position relative to the article's blocks. */
export function capturePosition(article: HTMLElement): SavedPosition {
  const blocks = Array.from(article.children) as HTMLElement[]
  const line = topInset()
  let index = 0
  for (let i = 0; i < blocks.length; i++) {
    if (blocks[i].getBoundingClientRect().top <= line) index = i
    else break
  }
  const offset = blocks[index] ? line - blocks[index].getBoundingClientRect().top : 0
  return { index, offset: Math.max(0, Math.round(offset)), y: Math.round(window.scrollY) }
}

/** Absolute scrollY for a saved position in the current layout, or undefined when that block is gone. */
export function resolvePosition(article: HTMLElement, pos: SavedPosition): number | undefined {
  const block = article.children[pos.index] as HTMLElement | undefined
  if (!block) return undefined
  return block.getBoundingClientRect().top + window.scrollY + pos.offset - topInset()
}
