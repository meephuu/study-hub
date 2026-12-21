import { inlineMd, type Card } from './data'
import s from './Flashcards.module.css'

/** Front: the word with part of speech + IPA. */
export function CardFront({ card, lang }: { card: Card; lang: string }) {
  const meta = [card.pos, card.ipa].filter(Boolean).join(' · ')
  return (
    <>
      <div className={s.word} lang={lang}>
        {card.front}
      </div>
      {meta && <div className={s.pos}>{meta}</div>}
    </>
  )
}

/** Back: meaning, Thai meaning, example + Thai, notes. */
export function CardBack({ card, lang }: { card: Card; lang: string }) {
  return (
    <div className={s.back}>
      <div className={s.meaning} lang={lang}>
        {card.back}
      </div>
      {card.meaningTh && (
        <div className={s.meaningTh} lang="th">
          {card.meaningTh}
        </div>
      )}
      {card.example && (
        <div className={s.example}>
          <span lang={lang} dangerouslySetInnerHTML={{ __html: inlineMd(card.example) }} />
          {card.exampleTh && (
            <span className={s.exampleTh} lang="th">
              {card.exampleTh}
            </span>
          )}
        </div>
      )}
      {card.notes && <div className={s.notes} dangerouslySetInnerHTML={{ __html: inlineMd(card.notes) }} />}
    </div>
  )
}
