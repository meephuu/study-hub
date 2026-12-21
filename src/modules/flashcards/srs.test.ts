import { describe, expect, it } from 'vitest'
import {
  buildQueue,
  dayEnd,
  forecast,
  formatInterval,
  grade,
  kindOf,
  preview,
  Rating,
  rebuildStates,
  State,
  studyDay,
  type CardState,
  type DayCounts,
  type Limits,
  type LoggedReview,
} from './srs'

const T = (s: string) => new Date(s)
const noCounts = (): DayCounts => ({ newByDeck: new Map(), newTotal: 0, reviews: 0 })
const limits = (over: Partial<Limits> = {}): Limits => ({ deckNew: new Map(), subjectNew: 20, reviews: 200, extraNew: 0, ...over })
let seq = 0
const rev = (at: string, card: string, rating: Rating): LoggedReview => ({ id: `r${String(seq++).padStart(4, '0')}`, at, entry: { card, rating: rating as never } })

describe('study day (04:00 Bangkok)', () => {
  it('a 01:00 session counts for the day before, 04:00 starts the new day', () => {
    // Bangkok = UTC+7
    expect(studyDay(T('2026-12-21T18:00:00Z'))).toBe('2026-12-21') // 01:00 on the 22nd
    expect(studyDay(T('2026-12-21T20:59:59Z'))).toBe('2026-12-21') // 03:59:59
    expect(studyDay(T('2026-12-21T21:00:00Z'))).toBe('2026-12-22') // 04:00
  })
  it('dayEnd is 04:00 Bangkok of the next calendar day', () => {
    expect(dayEnd('2026-12-21').toISOString()).toBe('2026-12-21T21:00:00.000Z')
  })
})

describe('FSRS glue', () => {
  const now = T('2026-12-21T03:00:00Z')
  it('a new card graded Good enters learning with a short step; Easy jumps to review', () => {
    const good = grade(undefined, Rating.Good, now)
    expect(good.state).toBe(State.Learning)
    expect(good.due.getTime() - now.getTime()).toBeLessThan(60 * 60_000)
    expect(grade(undefined, Rating.Easy, now).state).toBe(State.Review)
  })
  it('previews grow Again ≤ Hard ≤ Good ≤ Easy', () => {
    const p = preview(undefined, now)
    const t = [p[Rating.Again], p[Rating.Hard], p[Rating.Good], p[Rating.Easy]].map((d) => d.getTime())
    expect([...t].sort((a, b) => a - b)).toEqual(t)
  })
  it('is deterministic (no fuzz)', () => {
    let a: CardState | undefined
    let b: CardState | undefined
    for (const [i, r] of [Rating.Good, Rating.Good, Rating.Good, Rating.Hard].entries()) {
      const at = new Date(now.getTime() + i * 3 * 86_400_000)
      a = grade(a, r as never, at)
      b = grade(b, r as never, at)
    }
    expect(a!.due.toISOString()).toBe(b!.due.toISOString())
  })
  it('formats intervals', () => {
    const m = (min: number) => formatInterval(now, new Date(now.getTime() + min * 60_000))
    expect([m(0.5), m(10), m(180), m(23.5 * 60), m(2 * 1440), m(100 * 1440), m(500 * 1440)]).toEqual(['<1m', '10m', '3h', '1d', '2d', '3.3mo', '1.4y'])
  })
})

describe('rebuildStates', () => {
  it('replays the log in time order and counts today (new per deck, reviews)', () => {
    const log = [
      rev('2026-12-20T03:00:00Z', 'd1/a', Rating.Easy), // yesterday: new → review
      rev('2026-12-21T03:05:00Z', 'd1/b', Rating.Good), // today: new
      rev('2026-12-21T03:00:00Z', 'd2/c', Rating.Good), // today: new (earlier, listed later)
      rev('2026-12-21T03:10:00Z', 'd1/a', Rating.Good), // today: review
    ]
    const r = rebuildStates(log, '2026-12-21')
    expect(r.reviews.map((x) => x.card)).toEqual(['d1/a', 'd2/c', 'd1/b', 'd1/a'])
    expect(r.today.newTotal).toBe(2)
    expect(r.today.newByDeck.get('d1')).toBe(1)
    expect(r.today.reviews).toBe(1)
    expect(kindOf(r.states.get('d1/a'))).toBe('review')
  })
  it('skips undone reviews and cards no longer in content', () => {
    const a = rev('2026-12-21T03:00:00Z', 'd1/a', Rating.Again)
    const log: LoggedReview[] = [a, { id: 'u1', at: '2026-12-21T03:00:05Z', entry: { undo: a.id } }, rev('2026-12-21T03:01:00Z', 'd1/gone', Rating.Good)]
    const r = rebuildStates(log, '2026-12-21', new Set(['d1/a']))
    expect(r.states.size).toBe(0)
    expect(r.reviews.map((x) => x.card)).toEqual(['d1/gone'])
  })
  it('a review at 01:00 counts for the study day before', () => {
    const r = rebuildStates([rev('2026-12-21T18:00:00Z', 'd1/a', Rating.Good)], '2026-12-21')
    expect(r.today.newTotal).toBe(1)
  })
})

describe('buildQueue', () => {
  const now = T('2026-12-21T05:00:00Z') // 12:00 Bangkok
  const cards = (deck: string, n: number) => Array.from({ length: n }, (_, i) => ({ key: `${deck}/c${i}`, deck }))
  const reviewState = (dueIso: string): CardState => ({ ...grade(undefined, Rating.Easy, T('2026-12-01T00:00:00Z')), due: T(dueIso) })

  it('learning due first, then reviews (most overdue first), new cards 1 per 4 reviews', () => {
    const all = [...cards('r', 8), ...cards('n', 3), { key: 'l/x', deck: 'l' }]
    const states = new Map<string, CardState>()
    all.slice(0, 8).forEach((c, i) => states.set(c.key, reviewState(`2026-12-${String(10 + i).padStart(2, '0')}T00:00:00Z`)))
    states.set('l/x', { ...grade(undefined, Rating.Again, T('2026-12-21T04:00:00Z')) })
    const q = buildQueue(all, states, noCounts(), limits(), now)
    expect(q.items.map((x) => x.kind)).toEqual(['learning', 'review', 'review', 'review', 'review', 'new', 'review', 'review', 'review', 'review', 'new', 'new'])
    expect(q.items[1].key).toBe('r/c0')
    expect(q.counts).toEqual({ new: 3, learning: 1, review: 8 })
  })

  it('counts a review due later today (before 04:00 tomorrow) but not tomorrow', () => {
    const states = new Map([
      ['r/c0', reviewState('2026-12-21T20:00:00Z')], // 03:00 on the 22nd Bangkok: still today
      ['r/c1', reviewState('2026-12-21T22:00:00Z')], // 05:00 on the 22nd: tomorrow
    ])
    expect(buildQueue(cards('r', 2), states, noCounts(), limits(), now).items.map((x) => x.key)).toEqual(['r/c0'])
  })

  it('respects deck and subject new limits, minus what was seen today, plus "Study more"', () => {
    const all = [...cards('a', 10), ...cards('b', 10)]
    const l = limits({ deckNew: new Map([['a', 3]]), subjectNew: 5 })
    const seen: DayCounts = { newByDeck: new Map([['a', 1]]), newTotal: 1, reviews: 0 }
    const q = buildQueue(all, new Map(), seen, l, now)
    expect(q.items.map((x) => x.key)).toEqual(['a/c0', 'a/c1', 'b/c0', 'b/c1'])
    expect(q.newLeft).toBe(16)
    const more = buildQueue(all, new Map(), seen, { ...l, extraNew: 2 }, now)
    expect(more.counts.new).toBe(6)
  })

  it('caps reviews per day and reports the rest', () => {
    const states = new Map(cards('r', 5).map((c) => [c.key, reviewState('2026-12-20T00:00:00Z')]))
    const q = buildQueue(cards('r', 5), states, { ...noCounts(), reviews: 198 }, limits(), now)
    expect(q.counts.review).toBe(2)
    expect(q.overLimit).toBe(3)
  })

  it('learning cards a little in the future come last; later ones only as nextLearning', () => {
    const soon = grade(undefined, Rating.Good, T('2026-12-21T04:58:00Z')) // due ~10 min later
    const later = { ...soon, due: T('2026-12-21T07:00:00Z') }
    const q = buildQueue([{ key: 'a/s', deck: 'a' }, { key: 'a/l', deck: 'a' }, { key: 'a/n', deck: 'a' }], new Map([['a/s', soon], ['a/l', later]]), noCounts(), limits(), now)
    expect(q.items.map((x) => x.key)).toEqual(['a/n', 'a/s'])
    expect(q.nextLearning?.toISOString()).toBe('2026-12-21T07:00:00.000Z')
  })
})

describe('forecast', () => {
  it('buckets due cards by study day, overdue into today', () => {
    const now = T('2026-12-21T05:00:00Z')
    const s = (iso: string): CardState => ({ ...grade(undefined, Rating.Easy, T('2026-12-01T00:00:00Z')), due: T(iso) })
    const states = new Map([
      ['a', s('2026-12-19T00:00:00Z')],
      ['b', s('2026-12-21T20:00:00Z')],
      ['c', s('2026-12-22T05:00:00Z')],
      ['d', s('2027-02-01T00:00:00Z')],
    ])
    expect(forecast(states, now, 3)).toEqual([2, 1, 0])
  })
})
