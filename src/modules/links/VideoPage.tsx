import { Suspense, use, useEffect, useRef } from 'react'
import { Link } from 'react-router'
import { usePageTitle } from '@/app/title'
import { ComingSoon } from '@/components/layout/ComingSoon'
import { VideoPlayer, type VideoPlayerHandle } from '@/components/media/VideoPlayer'
import { Icon } from '@/components/ui/Icon'
import { indexOf } from '@/lib/content/contentIndex'
import { useRequiredSubject } from '@/lib/content/SubjectContext'
import { formatShort } from '@/lib/dates'
import type { Section } from '@/modules/registry'
import { useSubjectProgress } from '@/modules/stats'
import { AnswerSheet } from '../quiz/AnswerSheet'
import { isOpenable, loadSet, pct, reopen, setScore, type QuizSetData } from '../quiz/data'
import { SetBody, useQuizRecords } from '../quiz/SetBody'
import { markLinkDone, markLinkOpened } from '../linkStats'
import { SectionIntro } from './SectionIntro'
import type { LinkState } from './stats'
import p from './Practice.module.css'
import v from './VideoPage.module.css'

/**
 * `/:subject/links/:id` – one YouTube link played inside the site, with its quiz beside it (two columns on wide
 * screens; stacked on phones with the video sticky on top). docs/TOEIC-LISTENING.md §4.
 */
export function VideoPage({ section, linkId }: { section: Section; linkId: string }) {
  const subject = useRequiredSubject()
  const idx = indexOf(subject.id)
  const link = idx.links.find((l) => l.id === linkId)
  const progress = useSubjectProgress(subject)
  const player = useRef<VideoPlayerHandle>(null)
  usePageTitle(link?.title ?? 'Not found', subject.shortTitle)

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  if (!link || !link.youtube) {
    return (
      <ComingSoon title={link ? link.title : 'Video not found'} back={{ to: section.to, label: `Back to ${section.title}` }}>
        {link ? (
          <>
            This link isn't a video.{' '}
            <a href={link.url} target="_blank" rel="noopener noreferrer">
              Open it in a new tab ↗
            </a>
          </>
        ) : (
          `There is no video "${linkId}" in ${subject.shortTitle}.`
        )}
      </ComingSoon>
    )
  }

  const sec = idx.linkSections.find((x) => x.id === link.section)
  const state = progress.links.byId.get(link.id)
  const meta = link.quiz ? idx.quiz.find((q) => q.id === link.quiz) : undefined
  const setPromise = meta && isOpenable(meta) ? loadSet(subject.id, meta.id) : undefined
  const seek = (sec: number) => player.current?.seek(sec)
  // next video in file order (wraps to nothing at the end)
  const videos = idx.links.filter((l) => l.youtube)
  const nextVideo = videos[videos.indexOf(link) + 1]

  return (
    <div className={v.page}>
      <Link to={section.to} className={v.back}>
        <Icon name="left" size={16} /> {section.title}
        {sec ? ` · ${sec.short ?? sec.title}` : ''}
      </Link>
      <h1 className={v.h1}>{link.title}</h1>
      <p className={v.meta}>
        {[link.channel, link.minutes && `${link.minutes} min`, link.checkedAt && `checked ${formatShort(link.checkedAt)}`]
          .filter(Boolean)
          .join(' · ')}
        {state?.done && (
          <span className={p.done}>
            <Icon name="check" size={14} /> Done
          </span>
        )}
      </p>

      <div className={v.layout}>
        <div className={v.videoCol}>
          <div className={v.sticky}>
            <VideoPlayer
              ref={player}
              videoId={link.youtube.id}
              start={link.youtube.start}
              title={link.title}
              onFirstPlay={() => markLinkOpened(subject.id, link.id)}
            />
          </div>
          {link.note && <p className={v.note}>{link.note}</p>}
          {sec?.introHtml && (
            <div className={v.introWrap}>
              <SectionIntro section={sec} />
            </div>
          )}
        </div>

        <aside className={v.panel} aria-label="Practice">
          {setPromise ? (
            <Suspense fallback={<p className="small muted">Loading questions…</p>}>
              <QuizPanel promise={setPromise} onSeek={seek} />
            </Suspense>
          ) : (
            <NoQuiz linkId={link.id} state={state} />
          )}
          {nextVideo && (
            <Link to={`${section.to}/${nextVideo.id}`} className={v.nextLink}>
              <span className="small muted">Next video</span>
              <span className={v.nextTitle}>
                {nextVideo.title} <Icon name="right" size={16} />
              </span>
            </Link>
          )}
        </aside>
      </div>
    </div>
  )
}

function QuizPanel({ promise, onSeek }: { promise: Promise<QuizSetData>; onSeek: (sec: number) => void }) {
  const subject = useRequiredSubject()
  const set = use(promise)
  const recs = useQuizRecords(subject.id)
  if (set.kind === 'answer-sheet') return <AnswerSheet subjectId={subject.id} lang={subject.lang} set={set} recs={recs} onSeek={onSeek} />
  return <QuestionsPanel set={set} onSeek={onSeek} />
}

function QuestionsPanel({ set, onSeek }: { set: QuizSetData; onSeek: (sec: number) => void }) {
  const subject = useRequiredSubject()
  const recs = useQuizRecords(subject.id)
  const sc = setScore(set, recs)
  return (
    <section className={v.questions} aria-label={set.title}>
      <header className={v.qHead}>
        <div>
          <div className={v.qTitle}>
            Questions · <span className="num">{set.questions.length}</span>
          </div>
          <div className="small muted">
            {sc.done === 0
              ? 'Watch first, then answer. After each answer you can replay the part with the answer.'
              : `${sc.right} of ${sc.done} answered correct`}
          </div>
        </div>
        {sc.done > 0 && (
          <button
            type="button"
            className={v.ghost}
            onClick={() =>
              reopen(
                subject.id,
                set.id,
                set.questions.map((q) => q.id),
              )
            }
          >
            Redo
          </button>
        )}
      </header>
      <SetBody subjectId={subject.id} lang={subject.lang} set={set} recs={recs} reveal={false} visible={null} filter="all" onSeek={onSeek} />
      {sc.done === sc.total && (
        <p className={v.qDone}>
          Finished: <b>{sc.right}</b> of {sc.total} correct ({pct(sc.right, sc.total)}%).
        </p>
      )}
    </section>
  )
}

function NoQuiz({ linkId, state }: { linkId: string; state?: LinkState }) {
  const subject = useRequiredSubject()
  return (
    <section className={v.noQuiz}>
      <div className={v.qTitle}>No quiz for this video</div>
      <p className="small muted">Watch it once for the gist, then again with the hard parts on an A–B loop. Mark it done when you can follow it.</p>
      {state?.done ? (
        <span className={p.done}>
          <Icon name="check" size={14} /> Done
          {state.manual && (
            <button type="button" className={p.undo} onClick={() => markLinkDone(subject.id, linkId, false)}>
              Undo
            </button>
          )}
        </span>
      ) : (
        <button type="button" className={v.primary} onClick={() => markLinkDone(subject.id, linkId, true)}>
          <Icon name="check" size={16} /> Mark done
        </button>
      )}
    </section>
  )
}
