import { Route, Routes, useParams } from 'react-router'
import { useRequiredSubject } from '@/lib/content/SubjectContext'
import { sectionsOf } from '@/modules/registry'
import { ChapterList } from './ChapterList'
import { ChapterPage } from './ChapterPage'

/** Everything under `/:subject/summary/*`: the chapter list and one page per chapter. */
export default function SummaryPage() {
  const subject = useRequiredSubject()
  const section = sectionsOf(subject).find((s) => s.id === 'summary')!
  return (
    <Routes>
      <Route index element={<ChapterList section={section} />} />
      <Route path=":chapter" element={<ChapterRoute />} />
      <Route path="*" element={<ChapterRoute />} />
    </Routes>
  )
}

function ChapterRoute() {
  const subject = useRequiredSubject()
  const section = sectionsOf(subject).find((s) => s.id === 'summary')!
  const { chapter = '', '*': rest = '' } = useParams()
  return <ChapterPage section={section} chapterId={chapter || rest} />
}
