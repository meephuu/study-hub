/**
 * The Links module's stats (DESIGN §5.6, docs/TOEIC-LISTENING.md §3–4). Pure: from the content index, the
 * opened / done marks and the quiz stats. A link is **done** when
 *   - it was marked done by hand, or
 *   - it has a quiz and every question of it is answered (the sheet was checked), or
 *   - it is an external site (no in-site player) and it was opened.
 * A video without a quiz is done only by "Mark done".
 */
import { addDays, dayOf, today, weekday, type IsoDay } from '@/lib/dates'
import type { SubjectIndex } from '@/lib/content/contentIndex'
import type { SetProgress } from '../quiz/stats'

type LinkMeta = SubjectIndex['links'][number]

export interface LinkState {
  opened: boolean
  done: boolean
  /** when it became done (ISO timestamp) */
  doneAt?: string
  /** marked done by hand (can be undone) */
  manual: boolean
  quiz?: SetProgress
}

export interface LinksStats {
  byId: Map<string, LinkState>
  total: number
  done: number
  /** minutes of links done this week (Monday to today, Bangkok) */
  minutesThisWeek: number
  /** right / answered over the linked quizzes that have answers, 0–1; null when none answered */
  quizAverage: number | null
  /** first link in file order that is not done */
  next?: LinkMeta
}

/** Monday of the week that holds `day` */
export function weekStart(day: IsoDay): IsoDay {
  const order = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']
  return addDays(day, -order.indexOf(weekday(day)))
}

export function linksStats(
  links: LinkMeta[],
  opts: { opened: Map<string, string>; manual: Map<string, string>; quiz: Map<string, SetProgress>; now?: Date },
): LinksStats {
  const byId = new Map<string, LinkState>()
  const day = today(0, opts.now)
  const monday = weekStart(day)
  let done = 0
  let minutes = 0
  let right = 0
  let answered = 0
  let next: LinkMeta | undefined
  for (const l of links) {
    const openedAt = opts.opened.get(l.id)
    const manualAt = opts.manual.get(l.id)
    const q = l.quiz ? opts.quiz.get(l.quiz) : undefined
    const quizDone = !!q && q.total > 0 && q.answered === q.total
    const siteDone = !l.youtube && !!openedAt
    const doneAt = manualAt ?? (quizDone ? q!.lastAt : undefined) ?? (siteDone ? openedAt : undefined)
    const isDone = !!manualAt || quizDone || siteDone
    byId.set(l.id, { opened: !!openedAt, done: isDone, doneAt, manual: !!manualAt, quiz: q })
    if (q && q.answered > 0) {
      right += q.right
      answered += q.answered
    }
    if (isDone) {
      done++
      if (doneAt && l.minutes && dayOf(doneAt) >= monday && dayOf(doneAt) <= day) minutes += l.minutes
    } else if (!next) next = l
  }
  return { byId, total: links.length, done, minutesThisWeek: minutes, quizAverage: answered ? right / answered : null, next }
}
