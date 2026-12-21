import { Suspense, use, useEffect, useRef, useState, type PointerEvent as RPointerEvent } from 'react'
import { Link, useSearchParams } from 'react-router'
import { usePageTitle } from '@/app/title'
import { useFocusMode } from '@/components/layout/focus'
import { Icon } from '@/components/ui/Icon'
import { useRequiredSubject } from '@/lib/content/SubjectContext'
import type { Section } from '@/modules/registry'
import { CardBack, CardFront } from './CardFace'
import { cardKey, limitsOf, loadDecks, queueCards, recordReview, studyMore, toggleFlag, undoReview, useFlashData, visibleDecks, type Card, type Deck } from './data'
import { buildQueue, forecast, formatInterval, preview, Rating, type Grade } from './srs'
import q from '../quiz/Quiz.module.css'
import s from './Flashcards.module.css'

/** `/:subject/flashcards/review?deck=<id>` – the review session (DESIGN §5.3), full screen. */
export function ReviewPage({ section }: { section: Section }) {
  const subject = useRequiredSubject()
  const [params] = useSearchParams()
  const deckId = params.get('deck') ?? undefined
  const decks = visibleDecks(subject).filter((d) => !deckId || d.id === deckId)
  usePageTitle('Review', subject.shortTitle)
  useFocusMode()
  return (
    <Suspense fallback={<p className="muted" style={{ padding: 24 }}>Loading cards…</p>}>
      <Session
        key={deckId ?? '*'}
        section={section}
        deckIds={decks.map((d) => d.id)}
        deckTitle={deckId ? (decks[0]?.title ?? deckId) : 'All decks'}
        promise={loadDecks(subject.id, decks.map((d) => d.id))}
      />
    </Suspense>
  )
}

const GRADES: { r: Grade; label: string; cls?: string }[] = [
  { r: Rating.Again, label: 'Again', cls: s.again },
  { r: Rating.Hard, label: 'Hard' },
  { r: Rating.Good, label: 'Good', cls: s.good },
  { r: Rating.Easy, label: 'Easy' },
]
const SWIPE = 90

interface Done {
  logId: string
  key: string
  rating: Grade
  ms: number
}

function Session({ section, deckIds, deckTitle, promise }: { section: Section; deckIds: string[]; deckTitle: string; promise: Promise<Deck[]> }) {
  const subject = useRequiredSubject()
  const loaded = use(promise)
  const data = useFlashData(subject)
  const [now, setNow] = useState(() => new Date())
  const [revealed, setRevealed] = useState(false)
  const [done, setDone] = useState<Done[]>([])
  const [forced, setForced] = useState<string | null>(null)
  const [dx, setDx] = useState(0)
  const shownAt = useRef(Date.now())
  const startedAt = useRef(Date.now())
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null)

  const index = visibleDecks(subject).filter((d) => deckIds.includes(d.id))
  const cards = new Map<string, { card: Card; deck: Deck }>()
  for (const d of loaded) for (const c of d.cards) cards.set(cardKey(d.id, c.id), { card: c, deck: d })

  const queue = buildQueue(queueCards(index), data.states, data.today, limitsOf(subject, index, data.extraNew), now)
  const last = done.at(-1)?.key
  // the undone card comes back first; otherwise avoid the same card twice in a row when there is another
  const pick = forced && queue.items.some((x) => x.key === forced) ? queue.items.find((x) => x.key === forced) : queue.items[0]?.key === last && queue.items.length > 1 ? queue.items[1] : queue.items[0]
  const current = pick && cards.get(pick.key)
  const state = pick ? data.states.get(pick.key) : undefined
  const previews = pick ? preview(state, now) : null
  const remaining = queue.counts.new + queue.counts.learning + queue.counts.review

  // learning steps become due while the session is open
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30_000)
    return () => clearInterval(t)
  }, [])
  useEffect(() => {
    shownAt.current = Date.now()
  }, [pick?.key])

  const answer = (r: Grade) => {
    if (!pick || !revealed) return
    const ms = Math.min(Date.now() - shownAt.current, 120_000)
    const rec = recordReview(subject.id, pick.key, r, ms)
    setDone((d) => [...d, { logId: rec.id, key: pick.key, rating: r, ms }])
    setForced(null)
    setRevealed(false)
    setDx(0)
    setNow(new Date())
  }
  const undo = () => {
    const prev = done.at(-1)
    if (!prev) return
    undoReview(subject.id, prev.logId)
    setDone((d) => d.slice(0, -1))
    setForced(prev.key)
    setRevealed(true)
    setNow(new Date())
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      if ((e.key === ' ' || e.key === 'Enter') && pick && !revealed) {
        e.preventDefault()
        setRevealed(true)
      } else if (/^[1-4]$/.test(e.key) && revealed) {
        e.preventDefault()
        answer(Number(e.key) as Grade)
      } else if (e.key === ' ' && revealed) {
        e.preventDefault()
        answer(Rating.Good)
      } else if (e.key.toLowerCase() === 'z') {
        e.preventDefault()
        undo()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  /* phone: tap reveals; after that swipe right = Good, left = Again */
  const onDown = (e: RPointerEvent) => {
    if ((e.target as HTMLElement).closest('button')) return
    drag.current = { x: e.clientX, y: e.clientY, moved: false }
  }
  const onMove = (e: RPointerEvent) => {
    const d = drag.current
    if (!d || !revealed) return
    const ddx = e.clientX - d.x
    if (!d.moved && Math.abs(ddx) > 8 && Math.abs(ddx) > Math.abs(e.clientY - d.y)) {
      d.moved = true
      ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    }
    if (d.moved) setDx(ddx)
  }
  const onUp = () => {
    const d = drag.current
    drag.current = null
    if (!d) return
    if (!revealed) return setRevealed(true)
    if (dx > SWIPE) answer(Rating.Good)
    else if (dx < -SWIPE) answer(Rating.Again)
    else setDx(0)
  }

  const flagged = pick ? data.flags.has(pick.key) : false
  const total = done.length + remaining

  return (
    <div className={s.session}>
      <header className={q.setBar}>
        <Link to={section.to} className={q.close} aria-label={`End session, back to ${section.title}`} title="End session">
          <Icon name="x" />
        </Link>
        <div className={q.setBarText}>
          <div className={q.setTitle}>{subject.shortTitle} · Review</div>
          <div className="small muted">{deckTitle}</div>
        </div>
        {remaining > 0 && (
          <div className={`${s.rcount} num`} aria-label={`Remaining: ${queue.counts.new} new, ${queue.counts.learning} learning, ${queue.counts.review} review`}>
            <span className={`${s.cNew} ${pick?.kind === 'new' ? s.now : ''}`}>
              <b>{queue.counts.new}</b> new
            </span>
            <span className={`${s.cLearn} ${pick?.kind === 'learning' ? s.now : ''}`}>
              <b>{queue.counts.learning}</b> learning
            </span>
            <span className={`${s.cRev} ${pick?.kind === 'review' ? s.now : ''}`}>
              <b>{queue.counts.review}</b> review
            </span>
          </div>
        )}
      </header>
      <div className={s.rprog} aria-hidden>
        <i style={{ width: `${total ? (done.length / total) * 100 : 100}%` }} />
      </div>

      <div className={s.rbody}>
        {!pick || !current ? (
          <End
            section={section}
            done={done}
            startedAt={startedAt.current}
            newLeft={queue.newLeft}
            nextLearning={queue.nextLearning}
            tomorrow={forecast(data.states, now, 2)[1]}
            onMore={() => {
              studyMore(subject.id, data.day, 10)
              setNow(new Date())
            }}
            onUndo={done.length ? undo : undefined}
          />
        ) : (
          <>
            <div
              className={`${s.fcard} ${revealed ? s.revealed : ''} ${dx ? s.dragging : ''}`}
              style={dx ? { transform: `translateX(${dx}px) rotate(${dx / 30}deg)` } : undefined}
              onPointerDown={onDown}
              onPointerMove={onMove}
              onPointerUp={onUp}
              onPointerCancel={() => {
                drag.current = null
                setDx(0)
              }}
              aria-live="polite"
            >
              <span className={s.tab} aria-hidden />
              <span className={`${s.swipeTag} ${s.swipeGood}`} style={{ opacity: Math.max(0, Math.min(1, dx / SWIPE)) }} aria-hidden>
                Good
              </span>
              <span className={`${s.swipeTag} ${s.swipeAgain}`} style={{ opacity: Math.max(0, Math.min(1, -dx / SWIPE)) }} aria-hidden>
                Again
              </span>
              <button
                type="button"
                className={`${s.flagBtn} ${s.cardFlag}`}
                aria-pressed={flagged}
                aria-label={flagged ? 'Reported: tap to take the report back' : 'Report a problem with this card'}
                title={flagged ? 'Reported as wrong' : 'Report a problem'}
                onClick={() => toggleFlag(subject.id, pick.key, !flagged)}
              >
                <Icon name="flag" size={18} />
              </button>
              <div className={s.deckLabel}>{current.deck.title}</div>
              <CardFront card={current.card} lang={current.deck.lang} />
              {revealed ? <CardBack card={current.card} lang={current.deck.lang} /> : <div className={s.reveal}>
                  <span className={s.keysOnly}>Click the card or press Space to show the answer</span>
                  <span className={s.touchOnly}>Tap the card to show the answer</span>
                </div>}
            </div>

            <div className={s.dock}>
              {revealed && previews ? (
                <div className={s.grades} role="group" aria-label="How well did you remember?">
                  {GRADES.map((g) => (
                    <button key={g.r} type="button" className={`${s.grade} ${g.cls ?? ''}`} onClick={() => answer(g.r)}>
                      {g.label}
                      <small className="num">{formatInterval(now, previews[g.r])}</small>
                    </button>
                  ))}
                </div>
              ) : (
                <button type="button" className={s.showBtn} onClick={() => setRevealed(true)}>
                  Show answer
                </button>
              )}
              <div className={s.rhint}>
                <span className={s.keysOnly}>
                  <kbd>Space</kbd> show · <kbd>1</kbd>–<kbd>4</kbd> grade · <kbd>Z</kbd> undo
                </span>
                <span className={s.touchOnly}>Swipe right for Good, left for Again</span>
                <button type="button" className={s.undoBtn} onClick={undo} disabled={!done.length}>
                  <Icon name="undo" size={14} /> Undo
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

function End({
  section,
  done,
  startedAt,
  newLeft,
  nextLearning,
  tomorrow,
  onMore,
  onUndo,
}: {
  section: Section
  done: Done[]
  startedAt: number
  newLeft: number
  nextLearning?: Date
  tomorrow: number
  onMore: () => void
  onUndo?: () => void
}) {
  const again = done.filter((d) => d.rating === Rating.Again).length
  const minutes = Math.max(1, Math.round((Date.now() - startedAt) / 60_000))
  const time = (d: Date) => d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Bangkok' })
  return (
    <div className={q.done} style={{ width: 'min(620px, 100%)' }}>
      <p>
        <b>{done.length ? 'Done for now.' : 'Nothing to review right now.'}</b>
        {nextLearning ? ` Cards you are still learning come back at ${time(nextLearning)}.` : ''}
      </p>
      {done.length > 0 && (
        <div className={s.endStats}>
          <div>
            <b className="num">{done.length}</b>
            <span>cards reviewed</span>
          </div>
          <div>
            <b className="num">{Math.round((again / done.length) * 100)}%</b>
            <span>pressed Again</span>
          </div>
          <div>
            <b className="num">{minutes} min</b>
            <span>time spent</span>
          </div>
        </div>
      )}
      <p className="small muted">Tomorrow: {tomorrow} {tomorrow === 1 ? 'card' : 'cards'} due.</p>
      <div className={q.tools}>
        <Link className={q.primary} to={section.to}>
          Back to {section.title}
        </Link>
        <Link className={q.ghost} to="/">
          Home
        </Link>
        {newLeft > 0 && (
          <button type="button" className={q.ghost} onClick={onMore}>
            Study more: 10 new cards
          </button>
        )}
        {onUndo && (
          <button type="button" className={s.undoBtn} onClick={onUndo}>
            <Icon name="undo" size={14} /> Undo last card
          </button>
        )}
      </div>
    </div>
  )
}
