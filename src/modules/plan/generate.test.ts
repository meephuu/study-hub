import { describe, expect, it } from 'vitest'
import type { Roadmap } from '@/lib/content/schemas'
import { roadmapKey, roadmapStatus, type Checker } from '../roadmap/completion'
import { buildWork, generatePlan, reviewMinutes, studyDaysBetween, type PlanInput, type WorkItem } from './generate'

const ALL = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const
const item = (title: string, minutes: number, extra: Partial<WorkItem> = {}): WorkItem => ({ kind: 'custom', title, minutes, ...extra })
const plan = (over: Partial<PlanInput>) =>
  generatePlan({ work: [], start: '2026-12-21', minutesPerDay: 60, days: [...ALL], forecast: [], forecastFrom: '2026-12-21', ...over })

describe('roadmap completion', () => {
  const roadmap: Roadmap = {
    stages: [
      { id: 's1', title: 'One', topics: [{ id: 't1', title: 'T1', hours: 1, links: [{ chapter: 'c1' }, { quiz: 'q1' }] }] },
      { id: 's2', title: 'Two', topics: [{ id: 't2', title: 'T2', hours: 2, links: [{ deck: 'd1', learned: 0.5 }] }, { id: 't3', title: 'T3', hours: 1, links: [] }] },
    ],
  }
  const checker = (o: Partial<Checker> = {}): Checker => ({ chapterRead: () => true, quizScore: () => 0.8, deckLearned: () => 0, linkOpened: () => false, ...o })

  it('a topic is done when every criterion is met (quiz default 80 %)', () => {
    const r = roadmapStatus(roadmap, checker(), new Map())
    expect(r.stages[0].done).toBe(true)
    expect(r.current).toBe(1)
    expect(roadmapStatus(roadmap, checker({ quizScore: () => 0.79 }), new Map()).stages[0].done).toBe(false)
  })
  it('deck criterion uses its own learned share; a topic without links is never auto-done', () => {
    const r = roadmapStatus(roadmap, checker({ deckLearned: () => 0.5 }), new Map())
    expect(r.stages[1].topics.map((t) => t.done)).toEqual([true, false])
    expect(r.stages[1].doneHours).toBe(2)
  })
  it('manual overrides win both ways; overrides for removed topics are ignored', () => {
    const r = roadmapStatus(roadmap, checker(), new Map([['t1', false], ['t3', true], ['gone', true]]))
    expect(r.stages[0].done).toBe(false)
    expect(r.stages[1].topics[1].done).toBe(true)
    expect(r.doneHours).toBe(1)
  })
  it('roadmapKey changes with hours or links, not titles', () => {
    const k = roadmapKey(roadmap)
    expect(roadmapKey({ stages: [{ ...roadmap.stages[0], title: 'Renamed' }, roadmap.stages[1]] })).toBe(k)
    expect(roadmapKey({ stages: [{ ...roadmap.stages[0], topics: [{ ...roadmap.stages[0].topics[0], hours: 2 }] }, roadmap.stages[1]] })).not.toBe(k)
  })
})

describe('buildWork', () => {
  const base = {
    chapters: [{ id: 'c1', title: 'Intro', minutes: 12, read: false }],
    sets: [{ id: 'q1', title: 'Set 1', questions: 10 }],
    decks: [{ id: 'd1', title: 'Office', newPerDay: 15, unseen: 40 }],
    links: [{ id: 'l1', title: 'Video', minutes: 14 }],
  }
  it('turns unmet links into tasks, decks into daily chunks, the rest of the hours into practice', () => {
    const w = buildWork({
      ...base,
      topics: [
        { id: 't1', title: 'Start', hours: 2, done: false, links: [{ kind: 'chapter', ref: 'c1', met: true }, { kind: 'quiz', ref: 'q1', met: false }, { kind: 'deck', ref: 'd1', met: false }, { kind: 'link', ref: 'l1', met: false }] },
        { id: 't2', title: 'Done', hours: 5, done: true, links: [] },
      ],
    })
    expect(w.map((x) => [x.kind, x.minutes, x.count])).toEqual([
      ['quiz', 10, undefined],
      ['deck-new', 18, 15],
      ['deck-new', 18, 15],
      ['deck-new', 12, 10],
      ['link', 14, undefined],
      // 120 − (12 + 10 + 48 + 14) = 36
      ['custom', 36, undefined],
    ])
  })
  it('without a roadmap: unread chapters, then new cards', () => {
    expect(buildWork({ ...base, topics: null }).map((x) => x.kind)).toEqual(['chapter', 'deck-new', 'deck-new', 'deck-new'])
  })
})

describe('generatePlan', () => {
  it('study days follow the weekdays and stop before the deadline', () => {
    // 2026-12-21 is a Monday
    expect(studyDaysBetween('2026-12-21', '2026-12-28', ['mon', 'wed', 'sat'])).toEqual(['2026-12-21', '2026-12-23', '2026-12-26'])
  })

  it('fills days in order without splitting, capacity minus review time', () => {
    const r = plan({ work: [item('a', 40), item('b', 30), item('c', 20)], forecast: [30], deadline: '2027-01-10' })
    // day 1: review 30 cards = 4 min → 56 left: a (40) fits, b (30) doesn't
    expect(r.days['2026-12-21'].map((t) => t.title)).toEqual(['Review due cards (30)', 'a'])
    expect(r.days['2026-12-22'].map((t) => t.title)).toEqual(['b', 'c'])
    expect(r.fits).toBe(true)
    expect(r.finish).toBe('2026-12-22')
    expect(reviewMinutes(30)).toBe(4)
  })

  it('splits a task longer than a whole day', () => {
    const r = plan({ work: [item('long', 150)], deadline: '2027-01-10' })
    expect(r.days['2026-12-21'][0]).toMatchObject({ minutes: 60, part: [1, 3] })
    expect(r.days['2026-12-23'][0]).toMatchObject({ minutes: 30, part: [3, 3] })
  })

  it('one chunk of new cards per deck per day; other work may go ahead', () => {
    const chunk = item('d', 10, { kind: 'deck-new', ref: 'd1', count: 8 })
    const r = plan({ work: [chunk, { ...chunk }, item('x', 10)], deadline: '2027-01-10' })
    expect(r.days['2026-12-21'].map((t) => t.title)).toEqual(['d', 'x'])
    expect(r.days['2026-12-22'].map((t) => t.title)).toEqual(['d'])
  })

  it('keeps a buffer (last 10 % of study days) and reports what does not fit', () => {
    // 20 study days to 2027-01-10 → 2 buffer days, 18 work days of 60 min
    const r = plan({ work: Array.from({ length: 25 }, (_, i) => item(`w${i}`, 60)), deadline: '2027-01-10' })
    expect(r.workDays).toHaveLength(18)
    expect(r.bufferFrom).toBe('2027-01-08')
    expect(r.unscheduled).toHaveLength(7)
    expect(r.fits).toBe(false)
    // 60-min tasks are not split: 84 min/day (the average) still fits only one a day, 120 fits two
    expect(r.needMinutesPerDay).toBe(120)
    expect(plan({ work: Array.from({ length: 25 }, (_, i) => item(`w${i}`, 60)), deadline: '2027-01-10', minutesPerDay: 120 }).fits).toBe(true)
  })

  it('without a deadline runs at the set pace and gives the finish day', () => {
    const r = plan({ work: [item('a', 60), item('b', 60), item('c', 30)], days: ['mon', 'wed'] })
    expect(r.finish).toBe('2026-12-28')
    expect(r.fits).toBe(true)
    expect(r.bufferFrom).toBeUndefined()
  })

  it('kept (edited) days are left as they are', () => {
    const kept = { '2026-12-21': [{ id: 'mine', kind: 'custom' as const, title: 'mine', minutes: 5 }] }
    const r = plan({ work: [item('a', 30)], keep: kept, deadline: '2027-01-10' })
    expect(r.days['2026-12-21'].map((t) => t.id)).toEqual(['mine'])
    expect(r.days['2026-12-22'][0].title).toBe('a')
  })

  it('a passed deadline gives no work days', () => {
    const r = plan({ work: [item('a', 30)], deadline: '2026-12-21' })
    expect(r.deadlinePassed).toBe(true)
    expect(r.workDays).toEqual([])
  })

  it('task ids are stable for the same input', () => {
    const w = [item('a', 30, { kind: 'quiz', ref: 'q1' })]
    expect(plan({ work: w }).days['2026-12-21'][0].id).toBe('2026-12-21/quiz/q1')
  })
})
