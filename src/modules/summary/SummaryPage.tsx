import { Route, Routes, useLocation, useParams } from 'react-router'
import { SubNav } from '@/components/layout/SubNav'
import { useRequiredSubject } from '@/lib/content/SubjectContext'
import { sectionsOf } from '@/modules/registry'
import { ChapterList } from './ChapterList'
import { ChapterMenu } from './ChapterMenu'
import { ChapterPage } from './ChapterPage'

/** Everything under `/:subject/summary/*`: the chapter list, one page per chapter, and the chapter menu beside them. */
export default function SummaryPage() {
  const subject = useRequiredSubject()
  const section = sectionsOf(subject).find((s) => s.id === 'summary')!
  const { pathname } = useLocation()
  const currentId = pathname.split('/')[3] || undefined
  return (
    <>
      <SubNav label={`${subject.shortTitle} chapters`}>
        {(place, closeDrawer) => <ChapterMenu section={section} currentId={currentId} place={place} onPick={closeDrawer} />}
      </SubNav>
      <Routes>
        <Route index element={<ChapterList section={section} />} />
        <Route path=":chapter" element={<ChapterRoute />} />
        <Route path="*" element={<ChapterRoute />} />
      </Routes>
    </>
  )
}

function ChapterRoute() {
  const subject = useRequiredSubject()
  const section = sectionsOf(subject).find((s) => s.id === 'summary')!
  const { chapter = '', '*': rest = '' } = useParams()
  return <ChapterPage section={section} chapterId={chapter || rest} />
}
