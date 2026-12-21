import { useEffect, useState } from 'react'
import { Icon } from '@/components/ui/Icon'
import { store, useProgress } from '@/lib/store'
import { formatTime } from '@/lib/youtube'
import { answerKey, LETTERS, pct, questionState, quizNs, recordAttempt, reopen, setScore, type QuizSetData, type Records } from './data'
import s from './AnswerSheet.module.css'

/** Marks made while watching, before "Check answers": `<subject>/quiz` → `sheet:<set>` = { <question id>: choice } */
type Draft = Record<string, number>
const draftKey = (setId: string) => `sheet:${setId}`

/** the number the video says: "Question 7" (rendered as `<p>Question 7</p>`) → 7, so a Part 2 sheet starts at 7; else the row's position */
const questionNo = (prompt: string, i: number) => Number(/^(?:<p>)?\s*Question (\d+)\s*(?:<\/p>)?\s*$/.exec(prompt)?.[1] ?? i + 1)

const typing = (t: EventTarget | null) => {
  const el = t as HTMLElement | null
  return !!el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))
}

interface Props {
  subjectId: string
  lang?: string
  set: QuizSetData
  recs: Records
  /** seek the video beside the sheet; rows with `media.start` get a "▶ 2:41" button */
  onSeek?: (seconds: number) => void
  /** A–D / 1–4 mark the next empty row (default on) */
  keys?: boolean
}

/**
 * An answer sheet for a practice-test video (docs/TOEIC-LISTENING.md §5.1): the video asks the questions, Phu marks
 * A–D per row while it plays, then "Check answers" saves every marked row as a normal quiz answer (so scores, retry,
 * topic stats and the roadmap work as for any set). Then each row shows right / wrong, the explanation, the trap
 * type and a replay button. Marks survive a reload (saved as a draft until checked).
 */
export function AnswerSheet({ subjectId, lang, set, recs, onSeek, keys = true }: Props) {
  const ns = quizNs(subjectId)
  const [draftRaw, setDraft] = useProgress<Draft>(ns, draftKey(set.id))
  const draft = draftRaw ?? {}
  const [toggled, setToggled] = useState<Set<string>>(new Set())
  const rows = set.questions.map((q, i) => ({
    q,
    no: questionNo(q.prompt, i),
    // a full test groups its rows by Part: a heading where `section` changes
    group: q.section && q.section !== set.questions[i - 1]?.section ? q.section : undefined,
    st: questionState(q, recs.get(answerKey(set.id, q.id))),
  }))
  const open = rows.filter((r) => r.st.status === 'new')
  const marked = open.filter((r) => draft[r.q.id] !== undefined).length
  const sc = setScore(set, recs)

  // read the stored draft, not this render's copy: two marks before a re-render must both stay
  const mark = (qid: string, i: number) => setDraft({ ...(store.get<Draft>(ns, draftKey(set.id)) ?? {}), [qid]: i })
  const check = () => {
    store.batch(() => {
      for (const r of open) {
        const pick = draft[r.q.id]
        if (pick !== undefined) recordAttempt(subjectId, set.id, r.q, [pick])
      }
      // every marked open row is now an answer; nothing else is in the draft
      setDraft(undefined)
    })
    setToggled(new Set())
  }
  const redo = () => {
    store.batch(() => {
      reopen(
        subjectId,
        set.id,
        set.questions.map((q) => q.id),
      )
      setDraft(undefined)
    })
    setToggled(new Set())
  }

  // keyboard: A–D or 1–4 mark the first empty row
  const firstEmpty = open.find((r) => draft[r.q.id] === undefined)
  useEffect(() => {
    if (!keys || !firstEmpty) return
    const n = firstEmpty.q.choices.length
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || typing(e.target)) return
      const k = e.key.toLowerCase()
      const idx = /^[a-d]$/.test(k) ? k.charCodeAt(0) - 97 : /^[1-4]$/.test(k) ? Number(k) - 1 : -1
      if (idx < 0 || idx >= n) return
      e.preventDefault()
      mark(firstEmpty.q.id, idx)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const checkedAll = sc.done === sc.total

  return (
    <section className={s.sheet} aria-label={`Answer sheet, ${set.questions.length} questions`}>
      <header className={s.head}>
        <div>
          <div className={s.title}>
            Answer sheet · <span className="num">{set.questions.length}</span> Q
          </div>
          <div className="small muted">
            {sc.done === 0 ? 'Mark A–D while the video plays, then check.' : `${sc.right} of ${sc.done} checked answers correct`}
          </div>
        </div>
        {sc.done > 0 && (
          <div className={`${s.score} num`}>
            <b>{sc.right}</b>/{sc.total}
          </div>
        )}
      </header>

      <ol className={s.rows}>
        {rows.map(({ q, no, group, st }) => {
          const checked = st.status !== 'new'
          const pick = checked ? st.last?.pick[0] : draft[q.id]
          const right = st.status === 'right'
          const showWhy = checked && (toggled.has(q.id) ? right : !right)
          const start = q.media?.start
          return (
            <li
              key={q.id}
              className={`${s.row} ${checked ? (right ? s.right : s.wrong) : ''} ${firstEmpty?.q.id === q.id && keys ? s.current : ''}`}
              data-q={q.id}
            >
              {group && <div className={s.group}>{group}</div>}
              <div className={s.line}>
                <span className={`${s.no} num`}>{no}</span>
                <div className={s.bubbles} role="group" aria-label={`Question ${no}`}>
                  {q.choices.map((_, i) => {
                    const isAns = q.answer.includes(i)
                    const cls = checked ? (isAns ? s.bRight : pick === i ? s.bWrong : s.bDim) : pick === i ? s.bPicked : ''
                    return (
                      <button
                        key={i}
                        type="button"
                        className={`${s.bubble} ${cls}`}
                        aria-pressed={!checked ? pick === i : undefined}
                        aria-disabled={checked || undefined}
                        aria-label={`${LETTERS[i]}${checked && isAns ? ' (correct answer)' : ''}${checked && pick === i && !isAns ? ' (your answer)' : ''}`}
                        onClick={() => !checked && mark(q.id, i)}
                      >
                        {LETTERS[i]}
                      </button>
                    )
                  })}
                </div>
                <span className={s.end}>
                  {checked && (
                    <span className={s.verdict} aria-label={right ? 'Correct' : 'Wrong'}>
                      <Icon name={right ? 'check' : 'x'} size={16} />
                    </span>
                  )}
                  {onSeek && start !== undefined && (
                    <button
                      type="button"
                      className={s.seek}
                      onClick={() => onSeek(start)}
                      title={`Question ${no} starts at ${formatTime(start)}: play from here`}
                    >
                      <Icon name="play" size={12} />
                      <span className="num">{formatTime(start)}</span>
                    </button>
                  )}
                  {checked && (
                    <button
                      type="button"
                      className={s.why}
                      aria-expanded={showWhy}
                      onClick={() => setToggled((t) => (t.has(q.id) ? new Set([...t].filter((x) => x !== q.id)) : new Set(t).add(q.id)))}
                    >
                      Why
                    </button>
                  )}
                </span>
              </div>
              {showWhy && (
                <div className={s.explain} lang={lang}>
                  <div dangerouslySetInnerHTML={{ __html: q.explanation }} />
                  {!!q.tags?.length && (
                    <div className={s.tags}>
                      {q.tags.map((t) => (
                        <span key={t} className={s.tag}>
                          {t}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </li>
          )
        })}
      </ol>

      <footer className={s.foot}>
        {!checkedAll && (
          <button type="button" className={s.primary} disabled={marked === 0} onClick={check}>
            Check answers
            <span className="num">
              ({marked} of {open.length} marked)
            </span>
          </button>
        )}
        {checkedAll && (
          <p className={s.result}>
            Sheet checked: <b>{sc.right}</b> of {sc.total} correct ({pct(sc.right, sc.total)}%).
          </p>
        )}
        {(sc.done > 0 || marked > 0) && (
          <button type="button" className={s.ghost} onClick={redo}>
            Redo sheet
          </button>
        )}
      </footer>
      {keys && !checkedAll && (
        <p className={s.hint}>
          <kbd>A</kbd>–<kbd>D</kbd> mark the next empty row · tap a letter again to change it
        </p>
      )}
    </section>
  )
}
