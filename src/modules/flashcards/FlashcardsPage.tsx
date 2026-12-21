import { Route, Routes, useParams } from 'react-router'
import { useRequiredSubject } from '@/lib/content/SubjectContext'
import { sectionsOf } from '@/modules/registry'
import { DeckBrowser } from './DeckBrowser'
import { DeckList } from './DeckList'
import { ReviewPage } from './ReviewPage'

/** Everything under `/:subject/flashcards/*`: deck list, `review` (session), one browser per deck (`review` is a reserved deck id). */
export default function FlashcardsPage() {
  const subject = useRequiredSubject()
  const section = sectionsOf(subject).find((x) => x.id === 'flashcards')!
  return (
    <Routes>
      <Route index element={<DeckList section={section} />} />
      <Route path="review" element={<ReviewPage section={section} />} />
      <Route path=":deck" element={<DeckRoute />} />
    </Routes>
  )
}

function DeckRoute() {
  const subject = useRequiredSubject()
  const section = sectionsOf(subject).find((x) => x.id === 'flashcards')!
  const { deck = '' } = useParams()
  return <DeckBrowser section={section} deckId={deck} />
}
