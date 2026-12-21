/**
 * Roadmap completion (DESIGN §5.4), pure: a topic is done when every link's criterion is met, unless Phu set a
 * manual override. Stage progress = done topic hours / total hours; the current stage is the first not done.
 * The `Checker` is filled from the other modules' stats() (see useProgressContext in ../stats.ts).
 */
import type { Roadmap, RoadmapLink } from '@/lib/content/schemas'

export const DEFAULT_MIN_SCORE = 0.8
export const DEFAULT_LEARNED = 0.9

export interface Checker {
  chapterRead(id: string): boolean
  /** current score of a set, 0–1 */
  quizScore(id: string): number
  /** share of a deck's cards learned (stability ≥ 21 days), 0–1 */
  deckLearned(id: string): number
  linkOpened(id: string): boolean
}

export interface LinkStatus {
  link: RoadmapLink
  kind: 'chapter' | 'quiz' | 'deck' | 'link'
  ref: string
  met: boolean
  /** 0–1 towards the criterion */
  progress: number
  /** the criterion as text: "Read", "≥ 80 %", "90 % learned", "Opened" */
  criterion: string
}

export interface TopicStatus {
  id: string
  title: string
  hours: number
  links: LinkStatus[]
  /** every link met (a topic without links is never auto-done) */
  auto: boolean
  manual?: boolean
  done: boolean
}

export interface StageStatus {
  id: string
  title: string
  goal?: string
  topics: TopicStatus[]
  hours: number
  doneHours: number
  done: boolean
}

export interface RoadmapStatus {
  stages: StageStatus[]
  /** index of the first stage not done; stages.length when all done */
  current: number
  hours: number
  doneHours: number
}

const pctText = (x: number) => `${Math.round(x * 100)} %`

export function linkStatus(link: RoadmapLink, c: Checker): LinkStatus {
  if ('chapter' in link) {
    const met = c.chapterRead(link.chapter)
    return { link, kind: 'chapter', ref: link.chapter, met, progress: met ? 1 : 0, criterion: 'Read' }
  }
  if ('quiz' in link) {
    const min = link.minScore ?? DEFAULT_MIN_SCORE
    const s = c.quizScore(link.quiz)
    return { link, kind: 'quiz', ref: link.quiz, met: s >= min, progress: min ? Math.min(1, s / min) : 1, criterion: `≥ ${pctText(min)} correct` }
  }
  if ('deck' in link) {
    const min = link.learned ?? DEFAULT_LEARNED
    const s = c.deckLearned(link.deck)
    return { link, kind: 'deck', ref: link.deck, met: s >= min, progress: min ? Math.min(1, s / min) : 1, criterion: `${pctText(min)} learned` }
  }
  const met = c.linkOpened(link.link)
  return { link, kind: 'link', ref: link.link, met, progress: met ? 1 : 0, criterion: 'Opened' }
}

/** `manual`: topic id → true (done) / false (not done); ids of removed topics are simply never looked up. */
export function roadmapStatus(roadmap: Roadmap, c: Checker, manual: Map<string, boolean>): RoadmapStatus {
  const stages = roadmap.stages.map((st): StageStatus => {
    const topics = st.topics.map((t): TopicStatus => {
      const links = t.links.map((l) => linkStatus(l, c))
      const auto = links.length > 0 && links.every((l) => l.met)
      const m = manual.get(t.id)
      return { id: t.id, title: t.title, hours: t.hours, links, auto, manual: m, done: m ?? auto }
    })
    const hours = topics.reduce((a, t) => a + t.hours, 0)
    const doneHours = topics.filter((t) => t.done).reduce((a, t) => a + t.hours, 0)
    return { id: st.id, title: st.title, goal: st.goal, topics, hours, doneHours, done: topics.every((t) => t.done) }
  })
  const current = stages.findIndex((s) => !s.done)
  return {
    stages,
    current: current < 0 ? stages.length : current,
    hours: stages.reduce((a, s) => a + s.hours, 0),
    doneHours: stages.reduce((a, s) => a + s.doneHours, 0),
  }
}

/** A short fingerprint of the roadmap's shape (topics, hours, links): the plan notices when it changes. */
export function roadmapKey(roadmap: Roadmap | null): string {
  if (!roadmap) return ''
  return roadmap.stages.map((s) => `${s.id}[${s.topics.map((t) => `${t.id}:${t.hours}:${JSON.stringify(t.links)}`).join(',')}]`).join('|')
}
