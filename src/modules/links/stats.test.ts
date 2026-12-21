import { describe, expect, it } from 'vitest'
import { linksStats, weekStart } from './stats'

const link = (id: string, over: object = {}) => ({ id, title: id, kind: 'youtube', url: `https://youtu.be/${id}`, ...over })
const prog = (answered: number, total: number, right: number, lastAt = '2026-12-21T03:00:00Z') => ({ total, answered, right, score: right / total, lastAt })

describe('linksStats', () => {
  const now = new Date('2026-12-23T05:00:00Z') // Wednesday in Bangkok
  const links = [
    link('a', { youtube: { id: 'a' }, quiz: 'qa', minutes: 12 }),
    link('b', { youtube: { id: 'b' }, minutes: 10 }),
    link('c', { kind: 'official', url: 'https://www.ets.org/', minutes: 15 }),
    link('d', { youtube: { id: 'd' }, quiz: 'qd', minutes: 8 }),
  ]

  it('counts a checked quiz, a hand mark and an opened site as done', () => {
    const r = linksStats(links, {
      opened: new Map([['c', '2026-12-22T02:00:00Z'], ['b', '2026-12-22T02:00:00Z']]),
      manual: new Map(),
      quiz: new Map([['qa', prog(10, 10, 8)], ['qd', prog(3, 6, 1)]]),
      now,
    })
    expect([...r.byId].filter(([, s]) => s.done).map(([id]) => id)).toEqual(['a', 'c'])
    expect(r.done).toBe(2)
    // b is a video without a quiz: opening it is not enough
    expect(r.next?.id).toBe('b')
    expect(r.minutesThisWeek).toBe(12 + 15)
    expect(r.quizAverage).toBeCloseTo(9 / 13)
  })

  it('leaves out work done before this Monday', () => {
    const r = linksStats(links, { opened: new Map(), manual: new Map([['b', '2026-12-20T02:00:00Z']]), quiz: new Map(), now })
    expect(r.done).toBe(1)
    expect(r.minutesThisWeek).toBe(0)
    expect(r.quizAverage).toBeNull()
  })

  it('finds the Monday of a week', () => {
    expect(weekStart('2026-12-23')).toBe('2026-12-21')
    expect(weekStart('2026-12-21')).toBe('2026-12-21')
    expect(weekStart('2026-12-27')).toBe('2026-12-21')
  })
})
