/**
 * Flashcard scheduling (DESIGN §5.3): FSRS through `ts-fsrs` (default parameters, desired retention 0.90,
 * no fuzz so the same log always gives the same states), the 04:00 Bangkok day, daily limits and the queue.
 * Pure functions only: no store, no React. The review log is the source of truth; card states are rebuilt
 * from it (see `rebuildStates`).
 */
import { createEmptyCard, fsrs, generatorParameters, Rating, State, type Card as FsrsCard, type Grade } from 'ts-fsrs'
import { addDays, today, type IsoDay } from '@/lib/dates'

export { Rating, State }
export type { Grade }

/** The study day starts at 04:00 Bangkok: a 1 a.m. session still counts for the day before. */
export const DAY_START_HOUR = 4
export const DEFAULT_NEW_PER_DAY = 20
export const REVIEW_LIMIT = 200
/** stability (days) from which a card counts as "learned" */
export const LEARNED_STABILITY = 21
/** a learning card due within this many minutes may be shown early when nothing else is left */
export const LEARN_AHEAD_MIN = 20

const scheduler = fsrs(generatorParameters({ request_retention: 0.9, enable_fuzz: false, enable_short_term: true }))

export type CardState = FsrsCard

/** One entry of the `log` (append-only). A review, or the undo of an earlier review (by log id). */
export type LogEntry = { card: string; rating: Grade; elapsedMs?: number } | { undo: string }
export interface LoggedReview {
  id: string
  at: string
  entry: LogEntry
}

export const studyDay = (at: Date = new Date()): IsoDay => today(DAY_START_HOUR, at)

/** When the given study day ends (04:00 Bangkok = 21:00 UTC the day before the next day). */
export function dayEnd(day: IsoDay): Date {
  const next = addDays(day, 1)
  return new Date(`${next}T${String(DAY_START_HOUR).padStart(2, '0')}:00:00+07:00`)
}

export const emptyCard = (at: Date): CardState => createEmptyCard(at)

export function grade(state: CardState | undefined, rating: Grade, at: Date): CardState {
  return scheduler.next(state ?? emptyCard(at), at, rating).card
}

/** Next due date for each grade, for the interval preview on the grade buttons. */
export function preview(state: CardState | undefined, at: Date): Record<Grade, Date> {
  const rec = scheduler.repeat(state ?? emptyCard(at), at)
  return {
    [Rating.Again]: rec[Rating.Again].card.due,
    [Rating.Hard]: rec[Rating.Hard].card.due,
    [Rating.Good]: rec[Rating.Good].card.due,
    [Rating.Easy]: rec[Rating.Easy].card.due,
  } as Record<Grade, Date>
}

/** "<1m", "10m", "3h", "2d", "3.5mo", "1.2y" */
export function formatInterval(from: Date, to: Date): string {
  const min = (to.getTime() - from.getTime()) / 60_000
  if (min < 1) return '<1m'
  if (min < 60) return `${Math.round(min)}m`
  const h = min / 60
  if (h < 20) return `${Math.round(h)}h`
  const d = h / 24
  if (d < 30) return `${Math.round(d)}d`
  const mo = d / 30.4
  if (mo < 12) return `${trim(mo)}mo`
  return `${trim(d / 365)}y`
}
const trim = (n: number) => (n < 10 ? String(Math.round(n * 10) / 10) : String(Math.round(n)))

/* ---------------- rebuilding from the log ---------------- */

export interface DayCounts {
  /** cards seen for the first time today, per deck */
  newByDeck: Map<string, number>
  newTotal: number
  /** grades given to cards that were in review (learning steps don't count) */
  reviews: number
}

export interface Rebuilt {
  states: Map<string, CardState>
  today: DayCounts
  /** review entries still in effect (not undone), in time order */
  reviews: { id: string; at: string; card: string; rating: Grade; elapsedMs?: number; wasNew: boolean }[]
}

export const deckOf = (cardKey: string) => cardKey.slice(0, cardKey.indexOf('/'))

/**
 * Card states and today's counters from the review log. Undone reviews are skipped; entries are applied in
 * time order (a merged log from two devices may interleave). `known` limits states to cards still in content.
 */
export function rebuildStates(log: LoggedReview[], day: IsoDay, known?: Set<string>): Rebuilt {
  const undone = new Set<string>()
  for (const r of log) if ('undo' in r.entry) undone.add(r.entry.undo)
  const sorted = log.filter((r) => 'card' in r.entry && !undone.has(r.id)).sort((a, b) => a.at.localeCompare(b.at) || a.id.localeCompare(b.id))

  const states = new Map<string, CardState>()
  const counts: DayCounts = { newByDeck: new Map(), newTotal: 0, reviews: 0 }
  const reviews: Rebuilt['reviews'] = []
  for (const r of sorted) {
    const e = r.entry as Extract<LogEntry, { card: string }>
    const at = new Date(r.at)
    const before = states.get(e.card)
    const wasNew = !before || before.state === State.New
    states.set(e.card, grade(before, e.rating, at))
    reviews.push({ id: r.id, at: r.at, card: e.card, rating: e.rating, elapsedMs: e.elapsedMs, wasNew })
    if (studyDay(at) !== day) continue
    if (wasNew) {
      const d = deckOf(e.card)
      counts.newByDeck.set(d, (counts.newByDeck.get(d) ?? 0) + 1)
      counts.newTotal++
    } else if (before.state === State.Review) counts.reviews++
  }
  if (known) for (const k of [...states.keys()]) if (!known.has(k)) states.delete(k)
  return { states, today: counts, reviews }
}

/* ---------------- queue ---------------- */

export interface QueueCard {
  key: string
  deck: string
}
export interface Limits {
  /** per deck; a deck without its own value uses `subjectNew` */
  deckNew: Map<string, number | undefined>
  /** the subject's total new cards per day (and the default per deck) */
  subjectNew: number
  reviews: number
  /** extra new cards Phu asked for today ("Study more") */
  extraNew: number
}
export type Kind = 'new' | 'learning' | 'review'
export interface QueueItem {
  key: string
  kind: Kind
}
export interface Queue {
  items: QueueItem[]
  counts: Record<Kind, number>
  /** due reviews left out by the daily review limit */
  overLimit: number
  /** new cards left out by the new-card limits (for "Study more") */
  newLeft: number
  /** the next learning card due later than now + learn-ahead, if any */
  nextLearning?: Date
}

export const kindOf = (s: CardState | undefined): Kind =>
  !s || s.state === State.New ? 'new' : s.state === State.Review ? 'review' : 'learning'

/** Stable pseudo-random order for ties, so the queue doesn't reshuffle between renders. */
function hash(s: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193)
  return h >>> 0
}

/**
 * Today's queue (DESIGN §5.3): learning cards whose step is due → due reviews (most overdue first, ties in a
 * stable random order) → new cards interleaved 1 per 4 reviews. Learning cards due within LEARN_AHEAD_MIN
 * are shown early only when nothing else is left.
 */
export function buildQueue(cards: QueueCard[], states: Map<string, CardState>, counts: DayCounts, limits: Limits, now: Date): Queue {
  const day = studyDay(now)
  const end = dayEnd(day)
  const learningNow: { key: string; due: number }[] = []
  const learningSoon: { key: string; due: number }[] = []
  const due: { key: string; due: number }[] = []
  const fresh: QueueCard[] = []
  let nextLearning: number | undefined

  for (const c of cards) {
    const s = states.get(c.key)
    const kind = kindOf(s)
    if (kind === 'new') fresh.push(c)
    else if (kind === 'learning') {
      const t = s!.due.getTime()
      if (t <= now.getTime()) learningNow.push({ key: c.key, due: t })
      else if (t <= now.getTime() + LEARN_AHEAD_MIN * 60_000) learningSoon.push({ key: c.key, due: t })
      else if (nextLearning === undefined || t < nextLearning) nextLearning = t
    } else if (s!.due.getTime() <= end.getTime()) due.push({ key: c.key, due: s!.due.getTime() })
  }

  learningNow.sort((a, b) => a.due - b.due)
  learningSoon.sort((a, b) => a.due - b.due)
  due.sort((a, b) => a.due - b.due || hash(day + a.key) - hash(day + b.key))
  const reviewRoom = Math.max(0, limits.reviews - counts.reviews)
  const reviews = due.slice(0, reviewRoom)

  // new cards: per-deck room, then the subject total (+ "Study more")
  const totalRoom = Math.max(0, limits.subjectNew + limits.extraNew - counts.newTotal)
  const perDeck = new Map<string, number>()
  const news: QueueCard[] = []
  for (const c of fresh) {
    if (news.length >= totalRoom) break
    const cap = (limits.deckNew.get(c.deck) ?? limits.subjectNew) + limits.extraNew
    const used = (counts.newByDeck.get(c.deck) ?? 0) + (perDeck.get(c.deck) ?? 0)
    if (used >= cap) continue
    perDeck.set(c.deck, (perDeck.get(c.deck) ?? 0) + 1)
    news.push(c)
  }

  const items: QueueItem[] = learningNow.map((x) => ({ key: x.key, kind: 'learning' }))
  let r = 0
  let n = 0
  while (r < reviews.length || n < news.length) {
    for (let k = 0; k < 4 && r < reviews.length; k++) items.push({ key: reviews[r++].key, kind: 'review' })
    if (n < news.length) items.push({ key: news[n++].key, kind: 'new' })
  }
  for (const x of learningSoon) items.push({ key: x.key, kind: 'learning' })

  return {
    items,
    counts: { new: news.length, learning: learningNow.length + learningSoon.length, review: reviews.length },
    overLimit: due.length - reviews.length,
    newLeft: fresh.length - news.length,
    nextLearning: nextLearning === undefined ? undefined : new Date(nextLearning),
  }
}

/** How many cards fall due on each of the next `days` study days (day 0 = the rest of today). */
export function forecast(states: Map<string, CardState>, now: Date, days: number): number[] {
  const day = studyDay(now)
  const ends = Array.from({ length: days }, (_, i) => dayEnd(addDays(day, i)).getTime())
  const out = new Array<number>(days).fill(0)
  for (const s of states.values()) {
    if (s.state === State.New) continue
    const t = s.due.getTime()
    const i = ends.findIndex((e) => t <= e)
    if (i >= 0) out[i]++
  }
  return out
}
