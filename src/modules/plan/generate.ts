/**
 * Study plan generator (DESIGN §5.5), pure and unit tested. Two steps:
 * 1. `buildWork`: the remaining work as an ordered list of tasks (not-done roadmap topics → their unmet links;
 *    without a roadmap: unread chapters, then new cards).
 * 2. `generatePlan`: those tasks laid out over the study days, each day sized to the study time minus the
 *    forecast review time, with a buffer before the deadline.
 */
import { addDays, daysBetween, weekday, type IsoDay, type Weekday } from '@/lib/dates'

export type TaskKind = 'chapter' | 'quiz' | 'deck-new' | 'link' | 'review' | 'custom'

export interface WorkItem {
  kind: TaskKind
  /** chapter / set / deck / link id, or the topic id for a practice task */
  ref?: string
  title: string
  minutes: number
  /** new cards in a deck-new chunk */
  count?: number
  /** roadmap topic this work belongs to */
  topic?: string
}
export interface Task extends WorkItem {
  id: string
  /** "part 2 of 3" when a task longer than a day was split */
  part?: [number, number]
}

/* ---------------- 1. remaining work ---------------- */

export const MIN_PER_QUESTION = 1
export const MIN_PER_NEW_CARD = 1.2
export const LINK_DEFAULT_MIN = 10
export const REVIEW_SEC_PER_CARD = 8

export interface WorkInput {
  topics: {
    id: string
    title: string
    hours: number
    done: boolean
    links: { kind: 'chapter' | 'quiz' | 'deck' | 'link'; ref: string; met: boolean }[]
  }[] | null
  chapters: { id: string; title: string; minutes: number; read: boolean }[]
  sets: { id: string; title: string; questions: number }[]
  decks: { id: string; title: string; newPerDay: number; unseen: number }[]
  links: { id: string; title: string; minutes?: number }[]
}

function deckChunks(d: WorkInput['decks'][number], topic?: string): WorkItem[] {
  const out: WorkItem[] = []
  const size = Math.max(1, d.newPerDay)
  for (let left = d.unseen; left > 0; left -= size) {
    const k = Math.min(size, left)
    out.push({ kind: 'deck-new', ref: d.id, title: `New cards: ${d.title} (${k})`, minutes: Math.ceil(k * MIN_PER_NEW_CARD), count: k, topic })
  }
  return out
}

export function buildWork(w: WorkInput): WorkItem[] {
  const chapter = new Map(w.chapters.map((c) => [c.id, c]))
  const set = new Map(w.sets.map((s) => [s.id, s]))
  const deck = new Map(w.decks.map((d) => [d.id, d]))
  const link = new Map(w.links.map((l) => [l.id, l]))

  if (!w.topics) {
    return [
      ...w.chapters.filter((c) => !c.read).map((c): WorkItem => ({ kind: 'chapter', ref: c.id, title: `Read: ${c.title}`, minutes: c.minutes })),
      ...w.decks.flatMap((d) => deckChunks(d)),
    ]
  }

  const out: WorkItem[] = []
  for (const t of w.topics) {
    if (t.done) continue
    let planned = 0
    for (const l of t.links) {
      // the full size of every link counts towards the topic's hours, met or not
      if (l.kind === 'chapter') {
        const c = chapter.get(l.ref)
        const m = c?.minutes ?? 10
        planned += m
        if (!l.met) out.push({ kind: 'chapter', ref: l.ref, title: `Read: ${c?.title ?? l.ref}`, minutes: m, topic: t.id })
      } else if (l.kind === 'quiz') {
        const s = set.get(l.ref)
        const m = Math.max(5, (s?.questions ?? 5) * MIN_PER_QUESTION)
        planned += m
        if (!l.met) out.push({ kind: 'quiz', ref: l.ref, title: `Quiz: ${s?.title ?? l.ref}`, minutes: m, topic: t.id })
      } else if (l.kind === 'deck') {
        const d = deck.get(l.ref)
        if (!d) continue
        const chunks = deckChunks(d, t.id)
        planned += chunks.reduce((a, c) => a + c.minutes, 0)
        if (!l.met) out.push(...chunks)
      } else {
        const k = link.get(l.ref)
        const m = k?.minutes ?? LINK_DEFAULT_MIN
        planned += m
        if (!l.met) out.push({ kind: 'link', ref: l.ref, title: k?.title ?? l.ref, minutes: m, topic: t.id })
      }
    }
    const practice = Math.round(t.hours * 60 - planned)
    if (practice >= 5) out.push({ kind: 'custom', ref: t.id, title: `Practice: ${t.title}`, minutes: practice, topic: t.id })
  }
  return out
}

/* ---------------- 2. laying it out ---------------- */

export interface PlanInput {
  work: WorkItem[]
  /** first day that may get work */
  start: IsoDay
  /** exam / target day (no work on it); none = run at the set pace */
  deadline?: IsoDay
  minutesPerDay: number
  days: Weekday[]
  /** cards due per calendar day, index 0 = `forecastFrom` */
  forecast: number[]
  forecastFrom: IsoDay
  /** days whose tasks Phu edited: kept as they are, the generator fills around them */
  keep?: Record<IsoDay, Task[]>
  /** how far a plan without a deadline may run */
  horizonDays?: number
  /** internal: don't search for the minutes that would fit */
  noSearch?: boolean
}

export interface PlanResult {
  days: Record<IsoDay, Task[]>
  /** work that didn't fit before the buffer */
  unscheduled: WorkItem[]
  /** last day with planned work */
  finish?: IsoDay
  /** study days used for work (before the buffer) */
  workDays: IsoDay[]
  /** first buffer day (kept for review / mocks) */
  bufferFrom?: IsoDay
  /** the smallest minutes per day (up to 600) that fits everything before the buffer, when it doesn't fit;
   *  found by trying the generator itself, so unsplit tasks and one card chunk per deck per day count */
  needMinutesPerDay?: number
  fits: boolean
  deadlinePassed: boolean
}

export const reviewMinutes = (cards: number) => Math.ceil((cards * REVIEW_SEC_PER_CARD) / 60)

export function studyDaysBetween(start: IsoDay, endExclusive: IsoDay, days: Weekday[]): IsoDay[] {
  const out: IsoDay[] = []
  for (let d = start; daysBetween(d, endExclusive) > 0; d = addDays(d, 1)) if (days.includes(weekday(d))) out.push(d)
  return out
}

export function generatePlan(p: PlanInput): PlanResult {
  const horizon = p.horizonDays ?? 365
  const deadlinePassed = !!p.deadline && daysBetween(p.start, p.deadline) <= 0
  const all = deadlinePassed ? [] : studyDaysBetween(p.start, p.deadline ?? addDays(p.start, horizon), p.days)
  const buffer = p.deadline && all.length >= 5 ? Math.ceil(all.length * 0.1) : 0
  const workDays = all.slice(0, all.length - buffer)
  const dueOn = (d: IsoDay) => p.forecast[daysBetween(p.forecastFrom, d)] ?? 0

  const days: Record<IsoDay, Task[]> = {}
  const queue = p.work.map((w) => ({ ...w, part: 0, parts: 0 }))
  let finish: IsoDay | undefined

  for (const day of workDays) {
    const kept = p.keep?.[day]
    if (kept) {
      days[day] = kept
      finish = day
      continue
    }
    const tasks: Task[] = []
    const due = dueOn(day)
    const rev = due ? reviewMinutes(due) : 0
    if (due) tasks.push({ id: `${day}/review`, kind: 'review', title: `Review due cards (${due})`, minutes: rev })
    const capacity = p.minutesPerDay - rev
    let cap = capacity
    const decksToday = new Set<string>()
    for (let i = 0; i < queue.length && cap > 0; ) {
      const it = queue[i]
      // one chunk of new cards per deck per day; later work may go ahead of it
      if (it.kind === 'deck-new' && decksToday.has(it.ref!)) {
        i++
        continue
      }
      const empty = cap === capacity
      if (it.minutes <= cap) {
        const done = it.parts > 0
        tasks.push(toTask(day, it, done ? [it.part + 1, it.parts] : undefined))
        cap -= it.minutes
        if (it.kind === 'deck-new') decksToday.add(it.ref!)
        queue.splice(i, 1)
      } else if (empty && it.minutes > capacity) {
        // longer than a whole day: split it
        if (it.parts === 0) it.parts = Math.ceil(it.minutes / capacity)
        tasks.push(toTask(day, { ...it, minutes: cap }, [it.part + 1, it.parts]))
        it.part++
        it.minutes -= cap
        cap = 0
      } else break
    }
    if (tasks.some((t) => t.kind !== 'review')) finish = day
    if (tasks.length) days[day] = tasks
    if (!p.deadline && queue.length === 0) break
  }
  // buffer days still get their review task
  for (const day of all.slice(workDays.length)) {
    const due = dueOn(day)
    if (due) days[day] = [{ id: `${day}/review`, kind: 'review', title: `Review due cards (${due})`, minutes: reviewMinutes(due) }]
  }

  const unscheduled: WorkItem[] = queue.map((x) => ({ kind: x.kind, ref: x.ref, title: x.title, minutes: x.minutes, count: x.count, topic: x.topic }))
  const fits = unscheduled.length === 0
  let need: number | undefined
  if (!fits && workDays.length && !p.noSearch) need = smallestFit(p)
  return { days, unscheduled, finish, workDays, bufferFrom: buffer ? all[workDays.length] : undefined, needMinutesPerDay: need, fits, deadlinePassed }
}

const MAX_MINUTES = 600

/** Binary search on minutes per day; undefined when even MAX_MINUTES doesn't fit. */
function smallestFit(p: PlanInput): number | undefined {
  const fitsAt = (m: number) => generatePlan({ ...p, minutesPerDay: m, noSearch: true }).fits
  let lo = p.minutesPerDay
  let hi = MAX_MINUTES
  if (!fitsAt(hi)) return undefined
  while (hi - lo > 1) {
    const mid = Math.floor((lo + hi) / 2)
    if (fitsAt(mid)) hi = mid
    else lo = mid
  }
  return hi
}

function toTask(day: IsoDay, w: WorkItem, part?: [number, number]): Task {
  const { kind, ref, title, minutes, count, topic } = w
  const base = `${day}/${kind}/${ref ?? title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`
  return { id: part ? `${base}/${part[0]}` : base, kind, ref, title, minutes, count, topic, ...(part ? { part } : {}) }
}
