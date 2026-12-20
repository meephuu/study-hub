/**
 * The current page's outline ("On this page"), published by a page and shown by the shell. Chapter pages
 * set it so that at 1100–1279 px the TOC sits in the sidebar under the Summary section (DESIGN §2.2),
 * where the right column has no room. Plain in-memory state: not progress, never saved.
 */
import { useSyncExternalStore } from 'react'
import type { Heading } from '@/lib/hooks'

export interface PageOutline {
  /** absolute URL of the section the outline belongs under, e.g. /toeic/summary */
  section: string
  headings: Heading[]
  numbered: boolean
}

let current: PageOutline | null = null
const listeners = new Set<() => void>()

export function setOutline(o: PageOutline | null) {
  current = o
  listeners.forEach((l) => l())
}

export function useOutline(): PageOutline | null {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
    () => current,
  )
}
