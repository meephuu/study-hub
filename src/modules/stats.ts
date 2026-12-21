/**
 * The modules' stats() in one place (DESIGN §3.5 module contract). Each module owns a small synchronous
 * `stats.ts` that reads the content index and the store; Roadmap, Plan, Overview and Home only use these,
 * never another module's internals. `useSubjectProgress` recomputes when any of the subject's namespaces
 * change (and when the study day changes).
 */
import { useMemo } from 'react'
import { indexOf } from '@/lib/content/contentIndex'
import type { SubjectConfig } from '@/lib/content/subject'
import { store, useNamespaceVersion, type Namespace } from '@/lib/store'
import { flashStats, type FlashStats } from './flashcards/stats'
import { studyDay } from './flashcards/srs'
import { linksMarkedDone, linksOpenedAt } from './linkStats'
import { linksStats, type LinksStats } from './links/stats'
import { quizStats, type QuizStats } from './quiz/stats'
import { roadmapStatus, type Checker, type RoadmapStatus } from './roadmap/completion'
import { summaryStats, type SummaryStats } from './summary/stats'

export interface SubjectProgress {
  day: string
  summary: SummaryStats
  quiz: QuizStats
  flash: FlashStats
  opened: Set<string>
  links: LinksStats
  checker: Checker
  /** null when the subject has no roadmap.json */
  roadmap: RoadmapStatus | null
  manual: Map<string, boolean>
}

export const roadmapNs = (subjectId: string) => `${subjectId}/roadmap` as Namespace
export const planNs = (subjectId: string) => `${subjectId}/plan` as Namespace

export function subjectProgress(subject: SubjectConfig, now = new Date()): SubjectProgress {
  const summary = summaryStats(subject)
  const quiz = quizStats(subject)
  const flash = flashStats(subject, now)
  const openedAt = linksOpenedAt(subject)
  const opened = new Set(openedAt.keys())
  const links = linksStats(indexOf(subject.id).links, { opened: openedAt, manual: linksMarkedDone(subject), quiz: quiz.sets, now })
  const checker: Checker = {
    chapterRead: (id) => summary.read.has(id),
    quizScore: (id) => quiz.sets.get(id)?.score ?? 0,
    deckLearned: (id) => flash.learnedShare.get(id) ?? 0,
    // a link counts as opened once it is opened or done (a video can be marked done without playing it here)
    linkOpened: (id) => opened.has(id) || !!links.byId.get(id)?.done,
  }
  const manual = new Map(store.list<boolean>(roadmapNs(subject.id), 'manual:').map(([k, v]) => [k.slice(7), v]))
  const rm = indexOf(subject.id).roadmap
  return { day: studyDay(now), summary, quiz, flash, opened, links, checker, roadmap: rm ? roadmapStatus(rm, checker, manual) : null, manual }
}

const nss = (id: string): Namespace[] => ['summary', 'quiz', 'flashcards', 'links', 'roadmap', 'plan'].map((m) => `${id}/${m}` as Namespace)

export function useSubjectProgress(subject: SubjectConfig): SubjectProgress {
  const version = useNamespaceVersion(...nss(subject.id))
  const day = studyDay()
  return useMemo(
    () => subjectProgress(subject),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- version and day are the change signals
    [subject, version, day],
  )
}

/** Same, for several subjects at once (Home). */
export function useSubjectsProgress(subjects: SubjectConfig[]): Map<string, SubjectProgress> {
  const version = useNamespaceVersion(...subjects.flatMap((s) => nss(s.id)))
  const day = studyDay()
  return useMemo(
    () => new Map(subjects.map((s) => [s.id, subjectProgress(s)])),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- version and day are the change signals
    [subjects.map((s) => s.id).join('|'), version, day],
  )
}
