import { useState } from 'react'
import { Link } from 'react-router'
import { usePageTitle } from '@/app/title'
import { SoonBadge } from '@/components/layout/ComingSoon'
import { EmptyState } from '@/components/ui/SubjectBits'
import { addDays, formatShort } from '@/lib/dates'
import { useRequiredSubject } from '@/lib/content/SubjectContext'
import type { SubjectConfig } from '@/lib/content/subject'
import type { Section } from '@/modules/registry'
import { cardKey, deckIndexOf, limitsOf, queueCards, SHOW_DRAFTS, toggleFlag, useFlashData, visibleDecks, type DeckIndex, type FlashData } from './data'
import { buildQueue, dayEnd, forecast, kindOf, LEARNED_STABILITY, REVIEW_LIMIT } from './srs'
import q from '../quiz/Quiz.module.css'
import s from './Flashcards.module.css'

/** `/:subject/flashcards` – today's counts, decks with new / learning / due / learned, the week ahead, reported cards. */
export function DeckList({ section }: { section: Section }) {
  const subject = useRequiredSubject()
  usePageTitle(section.title, subject.shortTitle)
  const data = useFlashData(subject)
  const decks = visibleDecks(subject)
  const hidden = deckIndexOf(subject).filter((d) => d.status === 'draft' && !SHOW_DRAFTS)
  const now = new Date()
  const queue = buildQueue(queueCards(decks), data.states, data.today, limitsOf(subject, decks, data.extraNew), now)
  const due = queue.counts.new + queue.counts.learning + queue.counts.review
  const week = forecast(data.states, now, 7)

  return (
    <div className={q.page}>
      <div className={q.kind}>{subject.shortTitle}</div>
      <h1 className={q.h1}>{section.title}</h1>

      {deckIndexOf(subject).length === 0 ? (
        <EmptyState>No decks yet. They appear here once a deck file is added to this subject.</EmptyState>
      ) : (
        <>
          <div className={s.today}>
            <div>
              <div className={`${s.todayBig} num`}>
                {due} <span>{due === 1 ? 'card' : 'cards'} to study today</span>
              </div>
              <div className={s.counts} style={{ marginTop: 8 }}>
                <span className={s.cNew}>
                  <b className="num">{queue.counts.new}</b> new
                </span>
                <span className={s.cLearn}>
                  <b className="num">{queue.counts.learning}</b> learning
                </span>
                <span className={s.cRev}>
                  <b className="num">{queue.counts.review}</b> review
                </span>
              </div>
            </div>
            {due > 0 ? (
              <Link className={q.primary} to={`${section.to}/review`}>
                Review all
              </Link>
            ) : (
              <span className="small muted">{data.today.newTotal + data.today.reviews > 0 ? 'All done for today.' : 'Nothing due today.'}</span>
            )}
          </div>
          {queue.overLimit > 0 && (
            <div className={s.banner}>
              <b className="num">{queue.overLimit}</b> more reviews are due beyond today's limit of {REVIEW_LIMIT}. Catch up over the next few days: they stay in the queue, most overdue first.
            </div>
          )}

          <h2 className={q.h2}>Decks</h2>
          <ul className={s.decks}>
            {decks.map((d) => (
              <DeckRow key={d.id} subject={subject} section={section} deck={d} data={data} />
            ))}
            {hidden.map((d) => (
              <li key={d.id}>
                <div className={s.deckRow} style={{ gridTemplateColumns: 'minmax(0,1fr) auto' }}>
                  <span className={`${s.deckName} muted`}>
                    <b>{d.title}</b>
                  </span>
                  <SoonBadge />
                </div>
              </li>
            ))}
          </ul>

          <h2 className={q.h2}>Next 7 days</h2>
          <div className={s.week} aria-label="Cards due on each of the next 7 days">
            {week.map((n, i) => (
              <div key={i} className={s.wd}>
                <b className="num">{n}</b>
                {i === 0 ? 'Today' : formatShort(addDays(data.day, i)).split(' ')[0]}
              </div>
            ))}
          </div>

          <Flags subject={subject} data={data} decks={decks} />
        </>
      )}
    </div>
  )
}

function DeckRow({ subject, section, deck, data }: { subject: SubjectConfig; section: Section; deck: DeckIndex; data: FlashData }) {
  const end = dayEnd(data.day).getTime()
  let fresh = 0
  let learning = 0
  let due = 0
  let learned = 0
  for (const id of deck.cardIds) {
    const st = data.states.get(cardKey(deck.id, id))
    const k = kindOf(st)
    if (k === 'new') fresh++
    else if (k === 'learning') learning++
    else {
      if (st!.due.getTime() <= end) due++
      if (st!.stability >= LEARNED_STABILITY) learned++
    }
  }
  const q1 = buildQueue(queueCards([deck]), data.states, data.today, limitsOf(subject, [deck], data.extraNew), new Date())
  const todo = q1.counts.new + q1.counts.learning + q1.counts.review
  return (
    <li>
      <div className={s.deckRow}>
        <Link to={`${section.to}/${deck.id}`} className={s.deckName}>
          <b>
            {deck.title}
            {deck.status === 'draft' && <span className={q.badge}>Draft</span>}
          </b>
          <span className="small muted">{deck.cardIds.length} cards · browse</span>
        </Link>
        <div className={`${s.deckStats} num`}>
          <span className={s.cNew}>
            {fresh}
            <small>new</small>
          </span>
          <span className={s.cLearn}>
            {learning}
            <small>learning</small>
          </span>
          <span className={s.cRev}>
            {due}
            <small>due</small>
          </span>
          <span>
            {learned}
            <small>learned</small>
          </span>
        </div>
        {todo > 0 ? (
          <Link className={q.ghost} to={`${section.to}/review?deck=${encodeURIComponent(deck.id)}`}>
            Review {todo}
          </Link>
        ) : (
          <span className={`${q.ghost}`} style={{ visibility: 'hidden' }} aria-hidden>
            Review
          </span>
        )}
      </div>
    </li>
  )
}

/** Cards reported as wrong, with a copyable list for the next content session. */
function Flags({ subject, data, decks }: { subject: SubjectConfig; data: FlashData; decks: DeckIndex[] }) {
  const [copied, setCopied] = useState(false)
  if (data.flags.size === 0) return null
  const title = new Map(decks.map((d) => [d.id, d.title]))
  const rows = [...data.flags.entries()].sort((a, b) => a[1].at.localeCompare(b[1].at))
  const text = rows.map(([k, f]) => `${subject.id}/decks/${k.replace('/', '.json › ')} (reported ${f.at.slice(0, 10)})`).join('\n')
  return (
    <>
      <h2 className={q.h2}>Reported cards</h2>
      <p className="small muted" style={{ margin: '-4px 0 10px' }}>
        Cards you flagged as wrong during a review. Copy the list into the next content session to get them fixed.
      </p>
      <ul className={s.flags}>
        {rows.map(([k]) => {
          const [deck, card] = k.split('/')
          return (
            <li key={k}>
              <span>
                {card} <span className="muted small">· {title.get(deck) ?? deck}</span>
              </span>
              <button type="button" className={q.ghost} onClick={() => toggleFlag(subject.id, k, false)}>
                Remove
              </button>
            </li>
          )
        })}
      </ul>
      <button
        type="button"
        className={q.ghost}
        style={{ marginTop: 10 }}
        onClick={() => {
          void navigator.clipboard?.writeText(text).then(() => setCopied(true))
        }}
      >
        {copied ? 'Copied' : 'Copy list'}
      </button>
    </>
  )
}
