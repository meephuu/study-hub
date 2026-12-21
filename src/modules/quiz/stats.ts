/**
 * Quiz's public stats (DESIGN §3.5), worked out from the content index (question ids + hashes) and the
 * answer records, so nothing has to load a set. Same rules as data.ts `questionState`: the last attempt
 * counts if it was made on the current version of the question and the question isn't reopened.
 */
import { indexOf } from '@/lib/content/contentIndex'
import type { SubjectConfig } from '@/lib/content/subject'
import { store, type Namespace } from '@/lib/store'

interface Attempt {
  pick: number[]
  correct: boolean
  at: string
  h: string
}
interface AnswerRecord {
  attempts: Attempt[]
  open?: true
}

export interface SetProgress {
  total: number
  answered: number
  right: number
  /** right / total (0–1) */
  score: number
  /** time of the latest answer that still counts */
  lastAt?: string
}
export interface QuizStats {
  sets: Map<string, SetProgress>
  total: number
  answered: number
  right: number
}

export function quizStats(subject: SubjectConfig): QuizStats {
  const recs = new Map(store.list<AnswerRecord>(`${subject.id}/quiz` as Namespace, 'a:'))
  const sets = new Map<string, SetProgress>()
  let total = 0
  let answered = 0
  let right = 0
  for (const set of indexOf(subject.id).quiz) {
    const p: SetProgress = { total: set.questions, answered: 0, right: 0, score: 0 }
    set.questionIds.forEach((qid, i) => {
      const rec = recs.get(`a:${set.id}/${qid}`)
      const last = rec?.attempts.at(-1)
      if (!rec || rec.open || !last || last.h !== set.questionHashes[i]) return
      p.answered++
      if (last.pick.length > 0 && last.correct) p.right++
      if (!p.lastAt || last.at > p.lastAt) p.lastAt = last.at
    })
    p.score = p.total ? p.right / p.total : 0
    sets.set(set.id, p)
    total += p.total
    answered += p.answered
    right += p.right
  }
  return { sets, total, answered, right }
}
