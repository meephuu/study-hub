import { useState } from 'react'
import { figureUrl } from '@/components/content/Figure'
import { Icon } from '@/components/ui/Icon'
import { formatTime } from '@/lib/youtube'
import { LETTERS, type QuizQuestion, type Status } from './data'
import s from './Quiz.module.css'

/* Ported from Dis-Sys src/components/quiz/Quiz.tsx `QuestionCard`: instant feedback, explanation box, uppercase
 * letters, several accepted answers, "Show answer" and "Try again", image zoom on tap. Changed: English text,
 * Markdown/KaTeX rendered at build time, images from the subject's assets with `after: prompt | choices`,
 * presentational only (the container decides what a pick does), "outdated" note. */

interface Props {
  subjectId: string
  q: QuizQuestion
  /** "1", "Q3" … */
  label: string
  status: Status
  /** the pick that decides the status */
  pick?: number[]
  /** the whole set is revealed: show the answer without saving anything */
  peek?: boolean
  /** an older answer no longer counts because the question changed */
  outdated?: boolean
  /** content language of the explanation (prompts follow the page) */
  lang?: string
  onPick: (i: number) => void
  onShowAnswer?: () => void
  onTryAgain?: () => void
  /** a video beside the question: once answered, `media.start` becomes a "▶ 2:41" replay button */
  onSeek?: (seconds: number) => void
  /** show the question's tags (trap types) after answering */
  showTags?: boolean
}

export function QuestionCard({ subjectId, q, label, status, pick = [], peek = false, outdated, lang, onPick, onShowAnswer, onTryAgain, onSeek, showTags }: Props) {
  const answered = status !== 'new'
  const shown = answered || peek
  const [zoom, setZoom] = useState<string | null>(null)
  const cls = !shown ? '' : peek && !answered ? s.revealed : status === 'right' ? s.right : status === 'wrong' ? s.wrong : s.revealed
  const verdict = !shown ? null : !answered ? 'Answer' : status === 'right' ? 'Correct' : status === 'wrong' ? 'Wrong' : 'Answer shown'

  const images = (after: 'prompt' | 'choices') =>
    (q.images ?? [])
      .filter((img) => (img.after ?? 'prompt') === after)
      .map((img) => {
        const url = figureUrl(subjectId, img.src)
        return (
          <figure key={img.src} className={s.fig}>
            {url ? (
              <img src={url} alt={img.alt} loading="lazy" title="Tap to zoom" onClick={() => setZoom(url)} />
            ) : (
              <span className="small muted">[missing picture: {img.src}]</span>
            )}
          </figure>
        )
      })

  return (
    <div className={`${s.card} ${cls}`} data-q={q.id} data-status={shown ? status : 'new'}>
      <div className={s.qHead}>
        <span className={s.qNo}>Question {label}</span>
        {verdict && (
          <span className={s.verdict}>
            {status === 'right' && answered && <Icon name="check" size={14} />}
            {status === 'wrong' && answered && <Icon name="x" size={14} />}
            {verdict}
          </span>
        )}
      </div>
      {outdated && !answered && <p className={s.outdated}>This question changed after you answered it, so your old answer no longer counts.</p>}
      <div className={s.prompt} dangerouslySetInnerHTML={{ __html: q.prompt }} />
      {images('prompt')}
      <div className={s.choices} role="group" aria-label={`Question ${label} choices`}>
        {q.choices.map((c, i) => {
          const correct = q.answer.includes(i)
          const picked = pick.includes(i)
          const ccls = !shown ? '' : correct ? s.cRight : picked ? s.cWrong : s.cDim
          return (
            <button
              key={i}
              type="button"
              className={`${s.choice} ${ccls}`}
              onClick={() => !shown && onPick(i)}
              aria-disabled={shown || undefined}
              aria-label={`${LETTERS[i]}${shown && correct ? ' (correct answer)' : ''}${shown && picked && !correct ? ' (your answer)' : ''}`}
              data-choice={i}
            >
              <span className={s.letter}>{LETTERS[i]}</span>
              <span className={s.choiceText} dangerouslySetInnerHTML={{ __html: c }} />
            </button>
          )
        })}
      </div>
      {images('choices')}
      {shown && (
        <div className={s.explain} lang={lang}>
          <span className={s.explainTag}>Explanation</span>
          <div dangerouslySetInnerHTML={{ __html: q.explanation }} />
          {showTags && !!q.tags?.length && (
            <div className={s.qTags}>
              {q.tags.map((t) => (
                <span key={t} className={s.qTag}>
                  {t}
                </span>
              ))}
            </div>
          )}
        </div>
      )}
      <div className={s.cardFoot}>
        {shown && onSeek && q.media?.start !== undefined && (
          <button type="button" className={s.ghost} onClick={() => onSeek(q.media!.start!)} title="Play this part of the video again">
            <Icon name="play" size={14} /> <span className="num">{formatTime(q.media.start)}</span>
          </button>
        )}
        {q.answer.length > 1 && shown && <span className="small muted">This question accepts {q.answer.length} answers.</span>}
        {!shown && onShowAnswer && (
          <button type="button" className={s.ghost} onClick={onShowAnswer}>
            Show answer
          </button>
        )}
        {answered && onTryAgain && (
          <button type="button" className={s.ghost} onClick={onTryAgain}>
            Try again
          </button>
        )}
      </div>
      {zoom && (
        <div className={s.zoom} onClick={() => setZoom(null)} role="dialog" aria-label="Zoomed picture (tap to close)">
          <img src={zoom} alt="" />
        </div>
      )}
    </div>
  )
}
