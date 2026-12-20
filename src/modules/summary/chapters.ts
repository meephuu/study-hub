/**
 * The Summary module's view of a subject's chapters (DESIGN §5.1). Adapted from exam-summary-template
 * src/chapters/registry.ts (`chapterLabel`, `findChapter`, `firstReady`), now per subject and read from the
 * content index; the MDX itself is a lazy import per chapter (`chapters/<id>.mdx`, file name = id).
 */
import { lazy, type ComponentType, type LazyExoticComponent } from 'react'
import type { MDXComponents } from 'mdx/types'
import { indexOf, type ChapterIndex } from '@/lib/content/contentIndex'
import type { SubjectConfig } from '@/lib/content/subject'
import type { Namespace } from '@/lib/store'

export type Chapter = ChapterIndex

type MdxModule = { default: ComponentType<{ components?: MDXComponents }> }
const FILES = import.meta.glob<MdxModule>('/src/subjects/*/chapters/*.mdx')

/** Drafts open in `npm run dev` (marked "Draft") so content can be checked while it is written; in a build they are "Coming soon". */
export const SHOW_DRAFTS = import.meta.env.DEV

export const summaryNs = (subjectId: string) => `${subjectId}/summary` as Namespace

/** What the module saves in `<subject>/summary` (DESIGN §5.1). */
export const KEYS = {
  pos: (chapter: string) => `pos:${chapter}`,
  read: (chapter: string) => `read:${chapter}`,
  last: 'last',
} as const

export interface ReadMark {
  at: string
  how: 'scrolled' | 'marked'
}

export const chaptersOf = (subject: SubjectConfig): Chapter[] => indexOf(subject.id).chapters

export const isOpenable = (c: Chapter) => c.status === 'ready' || SHOW_DRAFTS

export const findChapter = (subject: SubjectConfig, id: string | undefined) => chaptersOf(subject).find((c) => c.id === id)

/** "Chapter 3", or the subtitle for extra pages and lettered numbers ("Cheat sheet") – Dis-Sys fix. */
export function chapterLabel(c: Chapter): string {
  if (c.group === 'extra' || typeof c.no === 'string') return c.subtitle
  return `Chapter ${c.no}`
}

/** Reading order: lessons, then extras (the index is already sorted that way). Only chapters that can be opened. */
export function neighbours(subject: SubjectConfig, id: string): { prev?: Chapter; next?: Chapter } {
  const list = chaptersOf(subject).filter(isOpenable)
  const i = list.findIndex((c) => c.id === id)
  if (i < 0) return {}
  return { prev: list[i - 1], next: list[i + 1] }
}

const cache = new Map<string, LazyExoticComponent<MdxModule['default']>>()

/** The chapter's MDX as a lazy component (one chunk per chapter), or undefined when the file is missing. */
export function chapterContent(subjectId: string, chapterId: string) {
  const key = `/src/subjects/${subjectId}/chapters/${chapterId}.mdx`
  const load = FILES[key]
  if (!load) return undefined
  let C = cache.get(key)
  if (!C) {
    C = lazy(load)
    cache.set(key, C)
  }
  return C
}

/** Source line for the header: "ETS · About the TOEIC … (Test overview)". Unknown refs are skipped (validate catches them). */
export function sourceLine(subject: SubjectConfig, c: Chapter): string | undefined {
  const parts = (c.sources ?? []).flatMap(({ ref, at }) => {
    const s = subject.sources.find((x) => x.id === ref)
    if (!s) return []
    const who = s.publisher ? `${s.publisher} · ` : ''
    return [`${who}${s.title}${at ? ` (${at})` : ''}`]
  })
  return parts.length ? parts.join('; ') : undefined
}
