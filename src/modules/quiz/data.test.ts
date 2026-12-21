import { beforeEach, describe, expect, it, vi } from 'vitest'
import { questionHash, renderSet } from '../../../scripts/content/quizRender'
import type { QuizSet } from '@/lib/content/schemas'

// data.ts imports the Vite virtual module, the content index and the real store: swap them for test doubles
vi.mock('virtual:quiz-sets', () => ({ default: {} }))
vi.mock('@/lib/content/contentIndex', () => ({ indexOf: () => ({ quiz: [] }) }))
vi.mock('@/lib/store', async () => {
  const { createMemoryAdapter } = await import('@/lib/store/adapters/memory')
  const { createStore } = await import('@/lib/store/store')
  return { store: createStore(createMemoryAdapter()) }
})

const { store } = await import('@/lib/store')
const { answerKey, isCorrectPick, questionState, quizNs, recordAttempt, reopen, setScore, topicStats, wrongPool } = await import('./data')
type AnswerRecord = import('./data').AnswerRecord
type Records = import('./data').Records

const raw = (over: Partial<QuizSet> = {}): QuizSet =>
  ({
    id: 's1',
    title: 'Set 1',
    topic: 'grammar/tenses',
    questions: [
      { id: 'q1', prompt: 'One', choices: ['a', 'b', 'c', 'd'], answer: [1], explanation: 'x', tags: ['passive'] },
      { id: 'q2', prompt: 'Two', choices: ['a', 'b', 'c', 'd'], answer: [0, 2], explanation: 'x', tags: ['passive', 'future'] },
      { id: 'q3', prompt: 'Three', choices: ['a', 'b'], answer: [0], explanation: 'x' },
    ],
    ...over,
  }) as QuizSet

const set = renderSet(raw())
const [q1, q2, q3] = set.questions
const recs = (): Records => new Map(store.list<AnswerRecord>(quizNs('t'), 'a:'))
beforeEach(() => store.reset('t'))

describe('questionHash', () => {
  it('ignores prompt and explanation edits, changes with choices or answers', () => {
    const base = { choices: ['a', 'b'], answer: [0] }
    expect(questionHash(base)).toBe(questionHash({ choices: [' a', 'b '], answer: [0] }))
    expect(questionHash({ choices: ['a', 'b'], answer: [1, 0] })).toBe(questionHash({ choices: ['a', 'b'], answer: [0, 1] }))
    expect(questionHash(base)).not.toBe(questionHash({ choices: ['a', 'b'], answer: [1] }))
    expect(questionHash(base)).not.toBe(questionHash({ choices: ['a', 'c'], answer: [0] }))
  })
})

describe('isCorrectPick', () => {
  it('accepts any of several answers, rejects an empty pick', () => {
    expect(isCorrectPick(q2, [0])).toBe(true)
    expect(isCorrectPick(q2, [2])).toBe(true)
    expect(isCorrectPick(q2, [1])).toBe(false)
    expect(isCorrectPick(q1, [])).toBe(false)
  })
})

describe('questionState', () => {
  const at = '2026-12-21T00:00:00.000Z'
  it('is new without a record', () => {
    expect(questionState(q1, undefined)).toEqual({ status: 'new', outdated: false, firstTry: undefined })
  })
  it('follows the last attempt and remembers the first try', () => {
    const rec: AnswerRecord = { attempts: [{ pick: [0], correct: false, at, h: q1.h }, { pick: [1], correct: true, at, h: q1.h }] }
    const st = questionState(q1, rec)
    expect(st.status).toBe('right')
    expect(st.firstTry).toBe(false)
  })
  it('treats "Show answer" ([] pick) as revealed', () => {
    expect(questionState(q1, { attempts: [{ pick: [], correct: false, at, h: q1.h }] }).status).toBe('revealed')
  })
  it('marks an attempt on an older version as outdated and the question as unanswered', () => {
    const st = questionState(q1, { attempts: [{ pick: [1], correct: true, at, h: 'deadbeef' }] })
    expect(st).toMatchObject({ status: 'new', outdated: true, firstTry: undefined })
  })
  it('is new (not outdated) after "Try again"', () => {
    const st = questionState(q1, { attempts: [{ pick: [0], correct: false, at, h: q1.h }], open: true })
    expect(st).toMatchObject({ status: 'new', outdated: false, firstTry: false })
  })
})

describe('writes', () => {
  it('keeps every attempt and clears "open" on the next answer', () => {
    recordAttempt('t', 's1', q1, [0])
    reopen('t', 's1', ['q1'])
    expect(recs().get(answerKey('s1', 'q1'))?.open).toBe(true)
    recordAttempt('t', 's1', q1, [1])
    const rec = recs().get(answerKey('s1', 'q1'))!
    expect(rec.open).toBeUndefined()
    expect(rec.attempts.map((a) => a.correct)).toEqual([false, true])
    expect(rec.attempts.every((a) => a.h === q1.h && !Number.isNaN(Date.parse(a.at)))).toBe(true)
  })
  it('reopen skips questions never answered', () => {
    reopen('t', 's1', ['q3'])
    expect(recs().get(answerKey('s1', 'q3'))).toBeUndefined()
  })
})

describe('scores, topics and the retry pool', () => {
  beforeEach(() => {
    recordAttempt('t', 's1', q1, [1]) // right
    recordAttempt('t', 's1', q2, [1]) // wrong
    recordAttempt('t', 's1', q3, []) // revealed
  })

  it('setScore counts revealed as answered but not right', () => {
    expect(setScore(set, recs())).toEqual({ total: 3, done: 3, right: 1, wrong: 2 })
  })

  it('setScore drops answers the edited question no longer accepts', () => {
    const edited = renderSet(raw({ questions: raw().questions.map((q) => (q.id === 'q1' ? { ...q, answer: [2] } : q)) }))
    expect(setScore(edited, recs())).toEqual({ total: 3, done: 2, right: 0, wrong: 2 })
  })

  it('topicStats: per topic and tag, weakest first', () => {
    const rows = topicStats([set], recs())
    const by = Object.fromEntries(rows.map((r) => [r.key, r]))
    expect(by['topic:grammar/tenses']).toMatchObject({ total: 3, answered: 3, right: 1 })
    expect(by['tag:passive']).toMatchObject({ total: 2, answered: 2, right: 1, firstTried: 2, firstRight: 1 })
    expect(by['tag:future']).toMatchObject({ total: 1, answered: 1, right: 0 })
    expect(rows[0].key).toBe('tag:future')
  })

  it('wrongPool: wrong + revealed, filtered by topic or tag; a fixed answer leaves the pool', () => {
    expect(wrongPool([set], recs()).map((x) => x.q.id)).toEqual(['q2', 'q3'])
    expect(wrongPool([set], recs(), 'tag:passive').map((x) => x.q.id)).toEqual(['q2'])
    expect(wrongPool([set], recs(), 'topic:other')).toEqual([])
    recordAttempt('t', 's1', q2, [2])
    expect(wrongPool([set], recs()).map((x) => x.q.id)).toEqual(['q3'])
  })
})
