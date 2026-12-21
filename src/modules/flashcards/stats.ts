/** Flashcards' public stats (DESIGN §3.5): today's queue, learned share per deck, due forecast. */
import type { SubjectConfig } from '@/lib/content/subject'
import { store } from '@/lib/store'
import { deckIndexOf, flashNs, limitsOf, queueCards, visibleDecks, type DayRecord } from './data'
import { buildQueue, deckOf, forecast, kindOf, LEARNED_STABILITY, rebuildStates, studyDay, type Kind, type LogEntry, type Rebuilt } from './srs'

export interface FlashStats {
  /** cards in today's queue by kind (after limits) */
  due: Record<Kind, number>
  dueTotal: number
  /** cards never seen, per deck */
  unseen: Map<string, number>
  /** share of a deck's cards with stability ≥ 21 days (0–1) */
  learnedShare: Map<string, number>
  learned: number
  total: number
  /** cards due on each of the next 60 study days (0 = today) */
  forecast: number[]
  today: Rebuilt['today']
  /** new cards first seen per `<day>|<deck>`, and grades given per day (for the plan's ticks on past days) */
  newByDayDeck: Map<string, number>
  gradedByDay: Map<string, number>
}

export function flashStats(subject: SubjectConfig, now = new Date()): FlashStats {
  const ns = flashNs(subject.id)
  const all = deckIndexOf(subject)
  const day = studyDay(now)
  const known = new Set(queueCards(all).map((c) => c.key))
  const log = store.readLog<LogEntry>(ns, 'log').map((r) => ({ id: r.id, at: r.at, entry: r.entry }))
  const { states, today, reviews } = rebuildStates(log, day, known)
  const newByDayDeck = new Map<string, number>()
  const gradedByDay = new Map<string, number>()
  for (const r of reviews) {
    const d = studyDay(new Date(r.at))
    gradedByDay.set(d, (gradedByDay.get(d) ?? 0) + 1)
    if (r.wasNew) {
      const k = `${d}|${deckOf(r.card)}`
      newByDayDeck.set(k, (newByDayDeck.get(k) ?? 0) + 1)
    }
  }
  const decks = visibleDecks(subject)
  const extra = store.get<DayRecord>(ns, `day:${day}`)?.extraNew ?? 0
  const q = buildQueue(queueCards(decks), states, today, limitsOf(subject, decks, extra), now)
  const unseen = new Map<string, number>()
  const learnedShare = new Map<string, number>()
  let learned = 0
  let total = 0
  for (const d of all) {
    let u = 0
    let l = 0
    for (const id of d.cardIds) {
      const st = states.get(`${d.id}/${id}`)
      if (kindOf(st) === 'new') u++
      else if (st!.stability >= LEARNED_STABILITY) l++
    }
    unseen.set(d.id, u)
    learnedShare.set(d.id, d.cardIds.length ? l / d.cardIds.length : 0)
    learned += l
    total += d.cardIds.length
  }
  return {
    due: q.counts,
    dueTotal: q.counts.new + q.counts.learning + q.counts.review,
    unseen,
    learnedShare,
    learned,
    total,
    forecast: forecast(states, now, 60),
    today,
    newByDayDeck,
    gradedByDay,
  }
}
