/**
 * The Flashcards module's data (DESIGN §5.3). Decks load lazily from `src/subjects/<subject>/decks/*.json`;
 * the queue only needs card ids, which come from the content index, so lists never load a deck.
 *
 * Saves in `<subject>/flashcards`:
 * - log `log`: `{ card, rating, elapsedMs }` per review, `{ undo: <log id> }` to take one back (source of truth)
 * - `f:<deck>/<card>` = `{ at, note? }`: a card Phu reported as wrong (for a content session)
 * - `day:<YYYY-MM-DD>` = `{ extraNew }`: "Study more" for that study day
 * Card states are rebuilt from the log in memory (no state cache yet: a year of reviews replays in a few ms).
 */
import { useMemo } from 'react'
import { indexOf } from '@/lib/content/contentIndex'
import type { Card, Deck } from '@/lib/content/schemas'
import type { SubjectConfig } from '@/lib/content/subject'
import { store, useNamespaceVersion, type LogRecord, type Namespace } from '@/lib/store'
import { DEFAULT_NEW_PER_DAY, rebuildStates, REVIEW_LIMIT, studyDay, type Grade, type Limits, type LogEntry, type QueueCard, type Rebuilt } from './srs'

export type { Card, Deck }

/** Drafts open in `npm run dev` (marked "Draft"); in a build they are "Coming soon" (same rule as chapters). */
export const SHOW_DRAFTS = import.meta.env.DEV

export const flashNs = (subjectId: string) => `${subjectId}/flashcards` as Namespace
export const cardKey = (deckId: string, cardId: string) => `${deckId}/${cardId}`
const LOG = 'log'

/* ---------------- decks ---------------- */

const deckFiles = import.meta.glob<Deck>('/src/subjects/*/decks/*.json', { import: 'default' })

export const deckIndexOf = (subject: SubjectConfig) => indexOf(subject.id).decks
export type DeckIndex = ReturnType<typeof deckIndexOf>[number]
export const isOpenable = (d: { status: 'draft' | 'ready' }) => d.status === 'ready' || SHOW_DRAFTS
export const visibleDecks = (subject: SubjectConfig) => deckIndexOf(subject).filter(isOpenable)

const cache = new Map<string, Promise<Deck>>()
export function loadDeck(subjectId: string, deckId: string): Promise<Deck> | undefined {
  const path = `/src/subjects/${subjectId}/decks/${deckId}.json`
  const load = deckFiles[path]
  if (!load) return undefined
  let p = cache.get(path)
  if (!p) cache.set(path, (p = load()))
  return p
}

const allCache = new Map<string, Promise<Deck[]>>()
export function loadDecks(subjectId: string, ids: string[]): Promise<Deck[]> {
  const k = `${subjectId}:${ids.join('|')}`
  let p = allCache.get(k)
  if (!p) {
    p = Promise.all(ids.map((id) => loadDeck(subjectId, id)).filter((x): x is Promise<Deck> => !!x))
    allCache.set(k, p)
  }
  return p
}

/** Every card of the given decks, in deck then file order (the order new cards are introduced). */
export const queueCards = (decks: DeckIndex[]): QueueCard[] => decks.flatMap((d) => d.cardIds.map((c) => ({ key: cardKey(d.id, c), deck: d.id })))

export function limitsOf(subject: SubjectConfig, decks: DeckIndex[], extraNew: number): Limits {
  return {
    deckNew: new Map(decks.map((d) => [d.id, d.newPerDay])),
    subjectNew: subject.flashcards?.newPerDay ?? DEFAULT_NEW_PER_DAY,
    reviews: REVIEW_LIMIT,
    extraNew,
  }
}

/* ---------------- progress ---------------- */

export interface Flag {
  at: string
  note?: string
}
export interface DayRecord {
  extraNew: number
}

export interface FlashData extends Rebuilt {
  day: string
  extraNew: number
  flags: Map<string, Flag>
}

/** States, today's counters, flags and "Study more" for a subject; recomputed when the namespace changes. */
export function useFlashData(subject: SubjectConfig): FlashData {
  const ns = flashNs(subject.id)
  const version = useNamespaceVersion(ns)
  const day = studyDay()
  return useMemo(
    () => {
      const known = new Set(queueCards(deckIndexOf(subject)).map((c) => c.key))
      const log = store.readLog<LogEntry>(ns, LOG).map((r) => ({ id: r.id, at: r.at, entry: r.entry }))
      const rebuilt = rebuildStates(log, day, known)
      const flags = new Map(store.list<Flag>(ns, 'f:').map(([k, v]) => [k.slice(2), v]))
      return { ...rebuilt, day, extraNew: store.get<DayRecord>(ns, `day:${day}`)?.extraNew ?? 0, flags }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps -- version is the change signal
    [ns, subject, day, version],
  )
}

export function recordReview(subjectId: string, key: string, rating: Grade, elapsedMs: number): LogRecord<LogEntry> {
  return store.append<LogEntry>(flashNs(subjectId), LOG, { card: key, rating, elapsedMs: Math.round(elapsedMs) })
}

export function undoReview(subjectId: string, logId: string) {
  store.append<LogEntry>(flashNs(subjectId), LOG, { undo: logId })
}

export function toggleFlag(subjectId: string, key: string, on: boolean) {
  const ns = flashNs(subjectId)
  if (on) store.set<Flag>(ns, `f:${key}`, { at: new Date().toISOString() })
  else store.delete(ns, `f:${key}`)
}

export function studyMore(subjectId: string, day: string, n: number) {
  const ns = flashNs(subjectId)
  const prev = store.get<DayRecord>(ns, `day:${day}`)?.extraNew ?? 0
  store.set<DayRecord>(ns, `day:${day}`, { extraNew: prev + n })
}

/* ---------------- text ---------------- */

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** Card text is plain text with `**bold**` and `*italic*` (examples bold the word); everything else is escaped. */
export function inlineMd(s: string): string {
  return esc(s)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*(?!\s)(.+?)\*(?!\*)/g, '$1<em>$2</em>')
}
