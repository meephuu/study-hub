/**
 * The open chapter's ## sections, published by the chapter page and read by the chapter menu (which lives in
 * the shell's module-menu column, outside the page's tree). In-memory only: not progress, never saved.
 */
import { useSyncExternalStore } from 'react'
import type { Heading } from '@/lib/hooks'

export interface ChapterOutline {
  chapterId: string
  headings: Heading[]
  numbered: boolean
}

let current: ChapterOutline | null = null
const listeners = new Set<() => void>()

export function setOutline(o: ChapterOutline | null) {
  current = o
  listeners.forEach((l) => l())
}

export function useOutline(): ChapterOutline | null {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
    () => current,
  )
}
