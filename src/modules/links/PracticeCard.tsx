import type { CSSProperties } from 'react'
import { Link } from 'react-router'
import { Icon } from '@/components/ui/Icon'
import { youtubeThumb } from '@/lib/youtube'
import type { LinkItem } from './LinkCard'
import type { LinkState } from './stats'
import s from './Links.module.css'
import p from './Practice.module.css'

const host = (url: string) => new URL(url).host.replace(/^www\./, '')

export interface QuizInfo {
  kind?: 'questions' | 'answer-sheet'
  questions: number
}

/** "Answer sheet · 10 Q" before any answer, "Quiz 8/10" after. */
export function quizBadge(info: QuizInfo, state?: LinkState) {
  const q = state?.quiz
  if (q && q.answered > 0) return `Quiz ${q.right}/${q.total}`
  return `${info.kind === 'answer-sheet' ? 'Answer sheet' : 'Quiz'} · ${info.questions} Q`
}

interface Props {
  link: LinkItem
  /** the video page (`/:subject/links/:id`) for a YouTube link; external links open in a new tab */
  to?: string
  state?: LinkState
  quiz?: QuizInfo
  onOpen?: () => void
  /** external links: "Mark done" / undo */
  onMarkDone?: (done: boolean) => void
}

/**
 * A practice item on the Links page with sections (docs/TOEIC-LISTENING.md §3): the LinkCard look, plus a YouTube
 * thumbnail with its length, the channel, a quiz badge and a Done mark. A YouTube card opens the video page; an
 * external site opens a new tab and has "Mark done". The whole card is one link (a stretched link), so the
 * Mark done button can sit in the footer without nesting a button inside the link.
 */
export function PracticeCard({ link: l, to, state, quiz, onOpen, onMarkDone }: Props) {
  const video = !!l.youtube && !!to
  const body = (
    <>
      <span className={`${s.shot} ${video ? p.thumb : ''}`}>
        {l.youtube ? (
          <img src={youtubeThumb(l.youtube.id)} alt="" loading="lazy" decoding="async" />
        ) : l.image ? (
          <img src={l.image} alt="" loading="lazy" decoding="async" />
        ) : (
          <span className={p.site}>
            <Icon name="external" size={22} />
            <span className={p.siteHost}>{host(l.url)}</span>
            {l.kind === 'official' && <span className={p.siteKind}>Official</span>}
          </span>
        )}
        {l.minutes && <span className={`${p.length} num`}>{l.minutes} min</span>}
        <span className={s.openPill}>
          {video ? (
            <>
              <Icon name="play" size={14} /> Watch
            </>
          ) : (
            <>
              Open site <Icon name="external" size={14} />
            </>
          )}
        </span>
      </span>
      <span className={s.body}>
        <span className={s.title}>{l.title}</span>
        {(l.channel || l.subtitle) && <span className={s.sub}>{l.channel ?? l.subtitle}</span>}
        {l.note && <span className={`${s.note} ${p.note}`}>{l.note}</span>}
      </span>
    </>
  )
  return (
    <div className={`${s.card} ${p.card}`} style={{ '--tab': l.color ?? 'var(--hl)' } as CSSProperties}>
      <span className={s.tab} aria-hidden />
      {video ? (
        <Link className={p.cover} to={to!}>
          {body}
        </Link>
      ) : (
        <a className={p.cover} href={l.url} target="_blank" rel="noopener noreferrer" onClick={onOpen} onAuxClick={onOpen}>
          {body}
        </a>
      )}
      <span className={s.foot}>
        <span className={p.badges}>
          {quiz ? (
            <span className={`${p.badge} ${state?.quiz?.answered ? p.badgeOn : ''} num`}>{quizBadge(quiz, state)}</span>
          ) : (
            <span className={s.host}>{video ? 'Video' : host(l.url)}</span>
          )}
        </span>
        {state?.done ? (
          <span className={p.done}>
            <Icon name="check" size={14} /> Done
            {state.manual && onMarkDone && (
              <button type="button" className={p.undo} onClick={() => onMarkDone(false)} aria-label={`Undo done for ${l.title}`}>
                Undo
              </button>
            )}
          </span>
        ) : onMarkDone && !video ? (
          <button type="button" className={p.mark} onClick={() => onMarkDone(true)}>
            Mark done
          </button>
        ) : state?.opened && !video ? (
          <span className={s.opened}>Opened</span>
        ) : null}
      </span>
    </div>
  )
}
