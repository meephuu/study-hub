import { Suspense, use, useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { usePageTitle } from '@/app/title'
import { useFocusMode } from '@/components/layout/focus'
import { Icon } from '@/components/ui/Icon'
import { useRequiredSubject } from '@/lib/content/SubjectContext'
import type { Section } from '@/modules/registry'
import { loadAllSets, pct, recordAttempt, wrongPool, type Attempt, type PoolItem, type QuizSetData } from './data'
import { QuestionCard } from './QuestionCard'
import { useQuizRecords } from './SetBody'
import s from './Quiz.module.css'

/** `/:subject/quiz/retry?topic=…` – questions whose last answer was wrong, one at a time (DESIGN §5.2). */
export function RetryPage({ section }: { section: Section }) {
  const subject = useRequiredSubject()
  usePageTitle('Retry wrong answers', subject.shortTitle)
  useFocusMode()
  return (
    <Suspense fallback={<p className="muted" style={{ padding: 24 }}>Loading questions…</p>}>
      <Session section={section} promise={loadAllSets(subject)} />
    </Suspense>
  )
}

function Session({ section, promise }: { section: Section; promise: Promise<QuizSetData[]> }) {
  const subject = useRequiredSubject()
  const sets = use(promise)
  const recs = useQuizRecords(subject.id)
  const [params] = useSearchParams()
  const topic = params.get('topic') ?? undefined
  const [round, setRound] = useState(0)
  // the pool is taken when a round starts; answering doesn't reshuffle it
  const [pool, setPool] = useState<PoolItem[]>(() => wrongPool(sets, recs, topic))
  const [i, setI] = useState(0)
  const [results, setResults] = useState<Map<string, Attempt>>(new Map())
  const nextRef = useRef<HTMLButtonElement>(null)

  const item = pool[i]
  const key = item ? `${item.set.id}/${item.q.id}` : ''
  const result = results.get(key)
  const finished = i >= pool.length
  const right = [...results.values()].filter((a) => a.correct).length

  const answer = (pick: number[]) => {
    if (!item || result) return
    const a = recordAttempt(subject.id, item.set.id, item.q, pick)
    setResults(new Map(results).set(key, a))
  }
  const next = () => setI((n) => n + 1)
  const again = () => {
    setPool(wrongPool(sets, recs, topic))
    setResults(new Map())
    setI(0)
    setRound((r) => r + 1)
  }

  useEffect(() => {
    if (result) nextRef.current?.focus()
  }, [result])
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [i, round])

  // keys: A–F / 1–9 pick, Enter = next
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const k = e.key.toLowerCase()
      const idx = /^[a-f]$/.test(k) ? k.charCodeAt(0) - 97 : /^[1-9]$/.test(k) ? Number(k) - 1 : -1
      if (item && !result && idx >= 0 && idx < item.q.choices.length) {
        e.preventDefault()
        answer([idx])
      } else if (e.key === 'Enter' && result && document.activeElement !== nextRef.current) {
        e.preventDefault()
        next()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const topicLabel = topic ? topic.replace(/^tag:/, '#').replace(/^topic:/, '') : 'All topics'
  const stillWrong = wrongPool(sets, recs, topic).length

  return (
    <div className={s.setPage}>
      <header className={s.setBar}>
        <Link to={section.to} className={s.close} aria-label={`End, back to ${section.title}`} title="End and go back">
          <Icon name="x" />
        </Link>
        <div className={s.setBarText}>
          <div className={s.setTitle}>Retry wrong answers</div>
          <div className="small muted">
            {subject.shortTitle} · {topicLabel}
          </div>
        </div>
        {!finished && (
          <div className={`${s.setScore} num`}>
            <b>{i + 1}</b>/{pool.length}
          </div>
        )}
      </header>
      <div className={s.setProgress} aria-hidden>
        <i className={s.pRight} style={{ width: `${pct(finished ? pool.length : i, pool.length)}%` }} />
      </div>

      <div className={s.setInner}>
        {pool.length === 0 ? (
          <div className={s.done}>
            <p>Nothing to retry{topic ? ' in this topic' : ''}: no wrong answers right now.</p>
            <Link className={s.primary} to={section.to}>
              Back to {section.title}
            </Link>
          </div>
        ) : finished ? (
          <div className={s.done}>
            <p>
              Round finished: <b>{right}</b> of {pool.length} correct this time.
              {stillWrong > 0 ? ` ${stillWrong} still to fix.` : ' Every wrong answer is fixed.'}
            </p>
            <div className={s.tools}>
              {stillWrong > 0 && (
                <button type="button" className={s.primary} onClick={again}>
                  <Icon name="retry" size={16} /> Retry the {stillWrong} left
                </button>
              )}
              <Link className={s.ghost} to={section.to}>
                Back to {section.title}
              </Link>
            </div>
          </div>
        ) : (
          <>
            <div className="small muted" style={{ marginBottom: 8 }}>
              From <Link to={`${section.to}/${item.set.id}`}>{item.set.title}</Link>
            </div>
            <QuestionCard
              key={`${round}:${key}`}
              subjectId={subject.id}
              q={item.q}
              label={String(item.set.questions.indexOf(item.q) + 1)}
              status={!result ? 'new' : result.pick.length === 0 ? 'revealed' : result.correct ? 'right' : 'wrong'}
              pick={result?.pick}
              lang={subject.lang}
              onPick={(c) => answer([c])}
              onShowAnswer={() => answer([])}
            />
            <div className={s.nextRow}>
              <span className="small muted">
                <kbd>A</kbd>–<kbd>D</kbd> answer · <kbd>Enter</kbd> next
              </span>
              <button ref={nextRef} type="button" className={s.primary} disabled={!result} onClick={next}>
                {i + 1 < pool.length ? 'Next question' : 'Finish'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
