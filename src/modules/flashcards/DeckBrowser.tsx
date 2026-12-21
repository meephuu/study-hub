import { Suspense, use, useState } from 'react'
import { Link } from 'react-router'
import { usePageTitle } from '@/app/title'
import { ComingSoon } from '@/components/layout/ComingSoon'
import { Icon } from '@/components/ui/Icon'
import { useRequiredSubject } from '@/lib/content/SubjectContext'
import type { Section } from '@/modules/registry'
import { CardBack, CardFront } from './CardFace'
import { cardKey, deckIndexOf, isOpenable, loadDeck, toggleFlag, useFlashData, type Card, type Deck } from './data'
import { dayEnd, formatInterval, kindOf, LEARNED_STABILITY, type CardState } from './srs'
import q from '../quiz/Quiz.module.css'
import s from './Flashcards.module.css'

/** `/:subject/flashcards/:deck` – every card with its state and next due date, searchable (DESIGN §5.3). */
export function DeckBrowser({ section, deckId }: { section: Section; deckId: string }) {
  const subject = useRequiredSubject()
  const meta = deckIndexOf(subject).find((d) => d.id === deckId)
  const p = meta && isOpenable(meta) ? loadDeck(subject.id, deckId) : undefined
  if (!meta || !p) return <Missing title={meta ? meta.title : 'Deck not found'} text={meta ? "This deck isn't ready yet. Coming soon." : `There is no deck "${deckId}" in ${subject.shortTitle}.`} section={section} />
  return (
    <Suspense fallback={<p className="muted">Loading cards…</p>}>
      <Browser key={deckId} section={section} promise={p} draft={meta.status === 'draft'} />
    </Suspense>
  )
}

function Missing({ title, text, section }: { title: string; text: string; section: Section }) {
  const subject = useRequiredSubject()
  usePageTitle(title, subject.shortTitle)
  return (
    <ComingSoon title={title} back={{ to: section.to, label: `Back to ${section.title}` }}>
      {text}
    </ComingSoon>
  )
}

type Filter = 'all' | 'new' | 'learning' | 'review' | 'flagged'
const FILTERS: [Filter, string][] = [
  ['all', 'All'],
  ['new', 'New'],
  ['learning', 'Learning'],
  ['review', 'Review'],
  ['flagged', 'Reported'],
]

function stateLabel(st: CardState | undefined, now: Date, end: number): string {
  const k = kindOf(st)
  if (k === 'new') return 'New'
  const due = st!.due.getTime()
  const when = due <= end ? 'due today' : `due in ${formatInterval(now, st!.due)}`
  if (k === 'learning') return `Learning · ${when}`
  return `${st!.stability >= LEARNED_STABILITY ? 'Learned' : 'Review'} · ${when}`
}

function Browser({ section, promise, draft }: { section: Section; promise: Promise<Deck>; draft: boolean }) {
  const subject = useRequiredSubject()
  const deck = use(promise)
  usePageTitle(deck.title, subject.shortTitle)
  const data = useFlashData(subject)
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [open, setOpen] = useState<string | null>(null)
  const now = new Date()
  const end = dayEnd(data.day).getTime()

  const needle = query.trim().toLowerCase()
  const matches = (c: Card) =>
    !needle || [c.front, c.back, c.meaningTh, c.example, ...(c.tags ?? [])].some((t) => t?.toLowerCase().includes(needle))
  const rows = deck.cards.filter((c) => {
    const key = cardKey(deck.id, c.id)
    if (!matches(c)) return false
    if (filter === 'flagged') return data.flags.has(key)
    return filter === 'all' || kindOf(data.states.get(key)) === filter
  })

  return (
    <div className={q.page}>
      <div className={q.kind}>
        <Link to={section.to} className="muted">
          {subject.shortTitle} · {section.title}
        </Link>
      </div>
      <h1 className={q.h1}>
        {deck.title}
        {draft && <span className={q.badge}>Draft</span>}
      </h1>
      <div className={q.tools} style={{ marginTop: 16 }}>
        <Link className={q.primary} to={`${section.to}/review?deck=${encodeURIComponent(deck.id)}`}>
          Review this deck
        </Link>
        <span className="small muted">{deck.cards.length} cards</span>
      </div>

      <div className={q.tools} style={{ marginTop: 22 }}>
        <input
          type="search"
          className={s.search}
          placeholder="Search words, meanings, examples"
          aria-label="Search cards"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <div className={q.seg} role="group" aria-label="Show cards" style={{ overflowX: 'auto', maxWidth: '100%' }}>
          {FILTERS.map(([v, label]) => (
            <button key={v} type="button" aria-pressed={filter === v} onClick={() => setFilter(v)}>
              {label}
            </button>
          ))}
        </div>
      </div>

      {rows.length === 0 ? (
        <p className={q.empty} style={{ marginTop: 14 }}>
          No cards match.
        </p>
      ) : (
        <ul className={s.cards}>
          {rows.map((c) => {
            const key = cardKey(deck.id, c.id)
            const flagged = data.flags.has(key)
            const isOpen = open === c.id
            return (
              <li key={c.id}>
                <div className={s.cardRow}>
                  <button type="button" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : c.id)}>
                    <b lang={deck.lang}>{c.front}</b>
                    <span className={s.gist}>
                      {c.meaningTh ? `${c.meaningTh} · ` : ''}
                      {c.back}
                    </span>
                  </button>
                  <span className={`${s.state} num`}>{stateLabel(data.states.get(key), now, end)}</span>
                  <button
                    type="button"
                    className={s.flagBtn}
                    aria-pressed={flagged}
                    aria-label={flagged ? `${c.front}: reported, tap to take the report back` : `Report a problem with ${c.front}`}
                    title={flagged ? 'Reported as wrong' : 'Report a problem'}
                    onClick={() => toggleFlag(subject.id, key, !flagged)}
                  >
                    <Icon name="flag" size={16} />
                  </button>
                </div>
                {isOpen && (
                  <div className={s.expanded}>
                    <CardFront card={c} lang={deck.lang} />
                    <CardBack card={c} lang={deck.lang} />
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
