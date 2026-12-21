import { useMemo, useState, type ReactNode } from 'react'
import { useProgressList } from '@/lib/store'
import { answerKey, quizNs, questionState, recordAttempt, reopen, type AnswerRecord, type QuizQuestion, type QuizSetData, type Records } from './data'
import { QuestionCard } from './QuestionCard'
import s from './Quiz.module.css'

/** All answer records of a subject's quiz, as a Map keyed `a:<set>/<q>`. */
export function useQuizRecords(subjectId: string): Records {
  const list = useProgressList<AnswerRecord>(quizNs(subjectId), 'a:')
  return useMemo(() => new Map(list), [list])
}

export type Filter = 'all' | 'todo' | 'wrong'

/**
 * Which questions a filter shows. Taken once when the filter is picked (template behaviour), so a card doesn't
 * vanish the moment you answer it.
 */
export function useFilter(set: QuizSetData, recs: Records): [Filter, (f: Filter) => void, Set<string> | null] {
  const [filter, setFilterState] = useState<Filter>('all')
  const [visible, setVisible] = useState<Set<string> | null>(null)
  const setFilter = (f: Filter) => {
    setFilterState(f)
    if (f === 'all') return setVisible(null)
    const v = new Set<string>()
    for (const q of set.questions) {
      const st = questionState(q, recs.get(answerKey(set.id, q.id))).status
      if (f === 'todo' ? st === 'new' : st === 'wrong' || st === 'revealed') v.add(q.id)
    }
    setVisible(v)
  }
  return [filter, setFilter, visible]
}

interface Props {
  subjectId: string
  lang?: string
  set: QuizSetData
  recs: Records
  /** answers shown without saving (view only) */
  reveal: boolean
  visible: Set<string> | null
  filter: Filter
  /** a video beside the set (video page): replay buttons and trap tags */
  onSeek?: (seconds: number) => void
}

/** The questions of one set; questions sharing a passage are grouped with the passage beside them (stacked on phones). */
export function SetBody({ subjectId, lang, set, recs, reveal, visible, filter, onSeek }: Props) {
  const shown = set.questions.filter((q) => !visible || visible.has(q.id))
  if (shown.length === 0)
    return <p className={s.empty}>{filter === 'wrong' ? 'No wrong answers in this set.' : 'Every question in this set is answered.'}</p>

  const number = new Map(set.questions.map((q, i) => [q.id, String(i + 1)]))
  const card = (q: QuizQuestion) => {
    const st = questionState(q, recs.get(answerKey(set.id, q.id)))
    return (
      <QuestionCard
        key={q.id}
        subjectId={subjectId}
        q={q}
        label={number.get(q.id)!}
        status={st.status}
        pick={st.last?.pick}
        peek={reveal}
        outdated={st.outdated}
        lang={lang}
        onPick={(i) => recordAttempt(subjectId, set.id, q, [i])}
        onShowAnswer={() => recordAttempt(subjectId, set.id, q, [])}
        onTryAgain={() => reopen(subjectId, set.id, [q.id])}
        onSeek={onSeek}
        showTags={!!onSeek}
      />
    )
  }

  // group consecutive questions by passage
  const groups: { passage?: string; qs: QuizQuestion[] }[] = []
  for (const q of shown) {
    const g = groups.at(-1)
    if (g && g.passage === q.passage) g.qs.push(q)
    else groups.push({ passage: q.passage, qs: [q] })
  }
  const passages = new Map((set.passages ?? []).map((p) => [p.id, p]))

  return (
    <div className={s.list}>
      {groups.map((g, i) => {
        const p = g.passage ? passages.get(g.passage) : undefined
        if (!p) return <Frag key={i}>{g.qs.map(card)}</Frag>
        return (
          <div key={i} className={s.passageGroup}>
            <details className={s.passage} open>
              <summary>
                {p.title ?? 'Passage'} <span className="muted small">· questions {g.qs.map((q) => number.get(q.id)).join(', ')}</span>
              </summary>
              <div className={s.passageText} dangerouslySetInnerHTML={{ __html: p.text }} />
            </details>
            <div className={s.list}>{g.qs.map(card)}</div>
          </div>
        )
      })}
    </div>
  )
}

function Frag({ children }: { children: ReactNode }) {
  return <>{children}</>
}
