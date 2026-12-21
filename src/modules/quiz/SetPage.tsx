import { Suspense, use, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { usePageTitle } from '@/app/title'
import { ComingSoon } from '@/components/layout/ComingSoon'
import { useFocusMode } from '@/components/layout/focus'
import { VideoPlayer, type VideoPlayerHandle } from '@/components/media/VideoPlayer'
import { Icon } from '@/components/ui/Icon'
import { useRequiredSubject } from '@/lib/content/SubjectContext'
import type { Section } from '@/modules/registry'
import { isOpenable, loadSet, pct, reopen, setIndexOf, setScore, type QuizSetData } from './data'
import { AnswerSheet } from './AnswerSheet'
import { SetBody, useFilter, useQuizRecords, type Filter } from './SetBody'
import s from './Quiz.module.css'

/** `/:subject/quiz/:set` – one question set, full screen (DESIGN §2.2 focus, §5.2). */
export function SetPage({ section, setId }: { section: Section; setId: string }) {
  const subject = useRequiredSubject()
  const meta = setIndexOf(subject).find((x) => x.id === setId)
  const p = meta && isOpenable(meta) ? loadSet(subject.id, setId) : undefined
  if (!meta || !p) {
    return (
      <Missing
        title={meta ? meta.title : 'Question set not found'}
        text={meta ? "This set isn't ready yet. Coming soon." : `There is no question set "${setId}" in ${subject.shortTitle}.`}
        back={{ to: section.to, label: `Back to ${section.title}` }}
      />
    )
  }
  return (
    <Suspense fallback={<p className="muted" style={{ padding: 24 }}>Loading questions…</p>}>
      <SetView key={setId} section={section} promise={p} draft={meta.status === 'draft'} />
    </Suspense>
  )
}

function Missing({ title, text, back }: { title: string; text: string; back: { to: string; label: string } }) {
  const subject = useRequiredSubject()
  usePageTitle(title, subject.shortTitle)
  return (
    <ComingSoon title={title} back={back}>
      {text}
    </ComingSoon>
  )
}

const FILTERS: [Filter, string][] = [
  ['all', 'All'],
  ['todo', 'Unanswered'],
  ['wrong', 'Wrong'],
]

function SetView({ section, promise, draft }: { section: Section; promise: Promise<QuizSetData>; draft: boolean }) {
  const subject = useRequiredSubject()
  const set = use(promise)
  usePageTitle(set.title, subject.shortTitle)
  useFocusMode()
  const recs = useQuizRecords(subject.id)
  const [reveal, setReveal] = useState(false)
  const [filter, setFilter, visible] = useFilter(set, recs)
  const sc = setScore(set, recs)
  const sheet = set.kind === 'answer-sheet'
  const player = useRef<VideoPlayerHandle>(null)
  const seek = set.media ? (sec: number) => player.current?.seek(sec) : undefined
  useSetKeys(!sheet)

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  return (
    <div className={s.setPage}>
      <header className={s.setBar}>
        <Link to={section.to} className={s.close} aria-label={`Close, back to ${section.title}`} title="Back to the set list">
          <Icon name="x" />
        </Link>
        <div className={s.setBarText}>
          <div className={s.setTitle}>
            {set.title}
            {draft && <span className={s.badge}>Draft</span>}
          </div>
          <div className="small muted">
            {subject.shortTitle} · {set.questions.length} questions{set.topic ? ` · ${set.topic}` : ''}
          </div>
        </div>
        <div className={`${s.setScore} num`} aria-label={`${sc.right} of ${sc.total} correct`}>
          <b>{sc.right}</b>/{sc.total}
          <span className="small muted"> correct</span>
        </div>
      </header>
      <div className={s.setProgress} aria-hidden>
        <i className={s.pRight} style={{ width: `${pct(sc.right, sc.total)}%` }} />
        <i className={s.pWrong} style={{ width: `${pct(sc.wrong, sc.total)}%` }} />
      </div>

      <div className={s.setInner}>
        {set.media && (
          <div className={s.setVideo}>
            <VideoPlayer ref={player} videoId={set.media.youtube} start={set.media.start} title={set.title} />
          </div>
        )}
        {sheet ? (
          <AnswerSheet subjectId={subject.id} lang={subject.lang} set={set} recs={recs} onSeek={seek} />
        ) : (
          <>
            <div className={s.toolbar}>
              <div className={s.seg} role="group" aria-label="Show questions">
                {FILTERS.map(([v, label]) => (
                  <button key={v} type="button" aria-pressed={filter === v} onClick={() => setFilter(v)}>
                    {label}
                  </button>
                ))}
              </div>
              <div className={s.tools}>
                <button type="button" className={`${s.ghost} ${reveal ? s.on : ''}`} aria-pressed={reveal} onClick={() => setReveal(!reveal)}>
                  {reveal ? 'Hide answers' : 'Show all answers'}
                </button>
                <button
                  type="button"
                  className={s.ghost}
                  disabled={sc.done === 0}
                  onClick={() => {
                    reopen(subject.id, set.id, set.questions.map((q) => q.id))
                    setFilter('all')
                  }}
                >
                  Redo set
                </button>
              </div>
            </div>
            <p className={s.hint}>
              <kbd>A</kbd>–<kbd>D</kbd> or <kbd>1</kbd>–<kbd>4</kbd> answer the next question · <kbd>Enter</kbd> go to the next unanswered one
            </p>
            <SetBody subjectId={subject.id} lang={subject.lang} set={set} recs={recs} reveal={reveal} visible={visible} filter={filter} onSeek={seek} />
          </>
        )}
        {sc.done === sc.total && (
          <div className={s.done}>
            <p>
              Set finished: <b>{sc.right}</b> of {sc.total} correct ({pct(sc.right, sc.total)}%).
            </p>
            <Link className={s.primary} to={section.to}>
              Back to {section.title}
            </Link>
          </div>
        )}
      </div>
    </div>
  )
}

const typing = (t: EventTarget | null) => {
  const el = t as HTMLElement | null
  return !!el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))
}

/** The "current" card: the first unanswered one that is (at least partly) on screen, else the first unanswered. */
function currentCard(): HTMLElement | null {
  const open = Array.from(document.querySelectorAll<HTMLElement>('[data-q][data-status="new"]'))
  return open.find((el) => el.getBoundingClientRect().bottom > 80) ?? open[0] ?? null
}

/** Keyboard (DESIGN §2.2): A–D or 1–4 pick a choice on the current card, Enter goes to the next unanswered card. */
export function useSetKeys(enabled = true) {
  useEffect(() => {
    if (!enabled) return
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || typing(e.target)) return
      const k = e.key.toLowerCase()
      const idx = /^[a-f]$/.test(k) ? k.charCodeAt(0) - 97 : /^[1-9]$/.test(k) ? Number(k) - 1 : -1
      if (idx >= 0) {
        const card = currentCard()
        const btn = card?.querySelector<HTMLButtonElement>(`[data-choice="${idx}"]`)
        if (btn) {
          e.preventDefault()
          btn.click()
        }
      } else if (e.key === 'Enter' && !(e.target instanceof HTMLButtonElement || e.target instanceof HTMLAnchorElement)) {
        const card = currentCard()
        if (card) {
          e.preventDefault()
          card.scrollIntoView({ behavior: 'smooth', block: 'center' })
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [enabled])
}
