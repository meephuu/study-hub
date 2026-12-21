/**
 * The Quiz module's data (DESIGN §5.2). Sets come from `virtual:quiz-sets` (rendered at build time, one lazy
 * chunk each). Answers live in `<subject>/quiz` as `a:<set>/<question>` = { attempts, open? }:
 * every attempt is kept (the template kept only the last pick), with the question's content hash.
 *
 * Adapted from exam-summary-template / Dis-Sys src/components/quiz/Quiz.tsx (score, filters, reveal, retry),
 * now keyed by stable ids and backed by the storage layer. Pure functions here; React in the components.
 */
import loaders from 'virtual:quiz-sets'
import type { RenderedQuestion, RenderedSet } from '../../../scripts/content/quizRender'
import { indexOf } from '@/lib/content/contentIndex'
import type { SubjectConfig } from '@/lib/content/subject'
import { store, type Namespace } from '@/lib/store'

export type QuizSetData = RenderedSet
export type QuizQuestion = RenderedQuestion

/** Drafts open in `npm run dev` (marked "Draft"); in a build they are "Coming soon" (same rule as chapters). */
export const SHOW_DRAFTS = import.meta.env.DEV

export const quizNs = (subjectId: string) => `${subjectId}/quiz` as Namespace
export const answerKey = (setId: string, qId: string) => `a:${setId}/${qId}`

export interface Attempt {
  /** chosen choice indexes; [] = answer revealed without answering ("Show answer") */
  pick: number[]
  correct: boolean
  at: string
  /** question content hash when answered */
  h: string
}
export interface AnswerRecord {
  attempts: Attempt[]
  /** "Try again" / "Redo set": the question shows as unanswered until the next attempt */
  open?: true
}

/* ---------------- sets ---------------- */

export const setIndexOf = (subject: SubjectConfig) => indexOf(subject.id).quiz
export type SetIndex = ReturnType<typeof setIndexOf>[number]
export const isOpenable = (s: { status: 'draft' | 'ready' }) => s.status === 'ready' || SHOW_DRAFTS
/** The sets this page shows: ready ones (plus drafts in dev), in file order. */
export const visibleSets = (subject: SubjectConfig) => setIndexOf(subject).filter(isOpenable)

const cache = new Map<string, Promise<QuizSetData>>()
export function loadSet(subjectId: string, setId: string): Promise<QuizSetData> | undefined {
  const key = `${subjectId}/${setId}`
  const load = loaders[key]
  if (!load) return undefined
  let p = cache.get(key)
  if (!p) {
    p = load()
    cache.set(key, p)
  }
  return p
}

const allCache = new Map<string, Promise<QuizSetData[]>>()
/** Every visible set of a subject (for the overview, topic stats and retry). */
export function loadAllSets(subject: SubjectConfig): Promise<QuizSetData[]> {
  const key = visibleSets(subject).map((s) => s.id).join('|')
  const ck = `${subject.id}:${key}`
  let p = allCache.get(ck)
  if (!p) {
    p = Promise.all(visibleSets(subject).map((s) => loadSet(subject.id, s.id)).filter((x): x is Promise<QuizSetData> => !!x))
    allCache.set(ck, p)
  }
  return p
}

/* ---------------- one question's state ---------------- */

export type Status = 'new' | 'right' | 'wrong' | 'revealed'

export interface QState {
  status: Status
  /** the attempt that decides the status (last one, if still valid) */
  last?: Attempt
  /** the last attempt was made before the question changed: it no longer counts */
  outdated: boolean
  /** first valid attempt was correct (undefined = never answered this version) */
  firstTry?: boolean
}

export function questionState(q: QuizQuestion, rec: AnswerRecord | undefined): QState {
  const valid = (rec?.attempts ?? []).filter((a) => a.h === q.h)
  const lastAny = rec?.attempts.at(-1)
  const outdated = !!lastAny && lastAny.h !== q.h
  const first = valid[0]
  const firstTry = first ? first.correct : undefined
  if (!rec || rec.open || !lastAny || outdated) return { status: 'new', outdated: !rec?.open && outdated, firstTry }
  const status: Status = lastAny.pick.length === 0 ? 'revealed' : lastAny.correct ? 'right' : 'wrong'
  return { status, last: lastAny, outdated: false, firstTry }
}

export const isCorrectPick = (q: QuizQuestion, pick: number[]) => pick.length > 0 && pick.every((i) => q.answer.includes(i))

/* ---------------- writes ---------------- */

export function recordAttempt(subjectId: string, setId: string, q: QuizQuestion, pick: number[]) {
  const ns = quizNs(subjectId)
  const key = answerKey(setId, q.id)
  const prev = store.get<AnswerRecord>(ns, key)
  const attempt: Attempt = { pick, correct: isCorrectPick(q, pick), at: new Date().toISOString(), h: q.h }
  store.set<AnswerRecord>(ns, key, { attempts: [...(prev?.attempts ?? []), attempt] })
  return attempt
}

/** "Try again": keep the history, show the question as unanswered. */
export function reopen(subjectId: string, setId: string, qIds: string[]) {
  const ns = quizNs(subjectId)
  store.batch(() => {
    for (const id of qIds) {
      const rec = store.get<AnswerRecord>(ns, answerKey(setId, id))
      if (rec && !rec.open) store.set<AnswerRecord>(ns, answerKey(setId, id), { ...rec, open: true })
    }
  })
}

/* ---------------- scores and stats ---------------- */

export type Records = Map<string, AnswerRecord>

export interface Score {
  total: number
  /** answered (right + wrong + revealed) */
  done: number
  right: number
  wrong: number
}

export function setScore(set: QuizSetData, recs: Records): Score {
  const s: Score = { total: set.questions.length, done: 0, right: 0, wrong: 0 }
  for (const q of set.questions) {
    const st = questionState(q, recs.get(answerKey(set.id, q.id))).status
    if (st === 'new') continue
    s.done++
    if (st === 'right') s.right++
    else s.wrong++
  }
  return s
}

export interface TopicRow {
  /** 'topic:grammar/tenses' or 'tag:passive' */
  key: string
  label: string
  kind: 'topic' | 'tag'
  total: number
  answered: number
  right: number
  firstTried: number
  firstRight: number
}

/** Accuracy per set topic and per question tag; weakest first, untouched topics last (DESIGN §5.2). */
export function topicStats(sets: QuizSetData[], recs: Records): TopicRow[] {
  const rows = new Map<string, TopicRow>()
  const bump = (kind: 'topic' | 'tag', label: string, st: QState) => {
    const key = `${kind}:${label}`
    const r = rows.get(key) ?? { key, label, kind, total: 0, answered: 0, right: 0, firstTried: 0, firstRight: 0 }
    r.total++
    if (st.status !== 'new') {
      r.answered++
      if (st.status === 'right') r.right++
    }
    if (st.firstTry !== undefined) {
      r.firstTried++
      if (st.firstTry) r.firstRight++
    }
    rows.set(key, r)
  }
  for (const set of sets)
    for (const q of set.questions) {
      const st = questionState(q, recs.get(answerKey(set.id, q.id)))
      if (set.topic) bump('topic', set.topic, st)
      for (const t of q.tags ?? []) bump('tag', t, st)
    }
  const acc = (r: TopicRow) => (r.answered ? r.right / r.answered : 2)
  return [...rows.values()].sort((a, b) => acc(a) - acc(b) || b.answered - a.answered || a.label.localeCompare(b.label))
}

export interface PoolItem {
  set: QuizSetData
  q: QuizQuestion
}

/** "Retry wrong answers": questions whose last valid attempt was wrong or only revealed. */
export function wrongPool(sets: QuizSetData[], recs: Records, topic?: string): PoolItem[] {
  const out: PoolItem[] = []
  for (const set of sets)
    for (const q of set.questions) {
      if (topic && !matchesTopic(set, q, topic)) continue
      const st = questionState(q, recs.get(answerKey(set.id, q.id))).status
      if (st === 'wrong' || st === 'revealed') out.push({ set, q })
    }
  return out
}

/** topic filter value: 'topic:<set topic>' or 'tag:<question tag>' */
export function matchesTopic(set: QuizSetData, q: QuizQuestion, key: string): boolean {
  const [kind, ...rest] = key.split(':')
  const label = rest.join(':')
  return kind === 'topic' ? set.topic === label : (q.tags ?? []).includes(label)
}

export const LETTERS = 'ABCDEFGHIJKL'
export const pct = (n: number, d: number) => (d ? Math.round((n / d) * 100) : 0)
