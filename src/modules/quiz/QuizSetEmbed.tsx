import { Suspense, use, useState } from 'react'
import { Link } from 'react-router'
import { useRequiredSubject } from '@/lib/content/SubjectContext'
import { sectionsOf } from '@/modules/registry'
import { loadSet, reopen, setScore, type QuizSetData } from './data'
import { SetBody, useFilter, useQuizRecords } from './SetBody'
import s from './Quiz.module.css'

/* Dis-Sys `QuizSet standalone`: a set at the end of a chapter, sharing its answers with the Quiz section.
 * The quiz page's filter doesn't apply here. In MDX: <QuizSet id="part5-tenses-1" /> */

export default function QuizSetEmbed({ id }: { id: string }) {
  const subject = useRequiredSubject()
  const p = loadSet(subject.id, id)
  if (!p) return <p className="small muted">[Question set "{id}" not found]</p>
  return (
    <Suspense fallback={<p className="small muted">Loading questions…</p>}>
      <Embed id={id} promise={p} />
    </Suspense>
  )
}

function Embed({ id, promise }: { id: string; promise: Promise<QuizSetData> }) {
  const subject = useRequiredSubject()
  const set = use(promise)
  const recs = useQuizRecords(subject.id)
  const [reveal, setReveal] = useState(false)
  const [filter, , visible] = useFilter(set, recs)
  const sc = setScore(set, recs)
  const quiz = sectionsOf(subject).find((x) => x.id === 'quiz')
  return (
    <section className={s.embed} aria-label={set.title}>
      <div className={s.embedHead}>
        <div>
          <div className={s.embedTitle}>{set.title}</div>
          <div className="small muted">
            {set.questions.length} questions · {sc.right} of {sc.total} correct
          </div>
        </div>
        <div className={s.tools}>
          <button type="button" className={`${s.ghost} ${reveal ? s.on : ''}`} aria-pressed={reveal} onClick={() => setReveal(!reveal)}>
            {reveal ? 'Hide answers' : 'Show all answers'}
          </button>
          {sc.done > 0 && (
            <button type="button" className={s.ghost} onClick={() => reopen(subject.id, set.id, set.questions.map((q) => q.id))}>
              Redo set
            </button>
          )}
          {quiz && (
            <Link className={s.ghost} to={`${quiz.to}/${id}`}>
              Open in {quiz.title}
            </Link>
          )}
        </div>
      </div>
      <SetBody subjectId={subject.id} lang={subject.lang} set={set} recs={recs} reveal={reveal} visible={visible} filter={filter} />
    </section>
  )
}
