import { Route, Routes, useParams } from 'react-router'
import { useRequiredSubject } from '@/lib/content/SubjectContext'
import { sectionsOf } from '@/modules/registry'
import { QuizOverview } from './QuizOverview'
import { RetryPage } from './RetryPage'
import { SetPage } from './SetPage'

/** Everything under `/:subject/quiz/*`: overview, `retry`, and one page per set (`retry` is a reserved set id). */
export default function QuizPage() {
  const subject = useRequiredSubject()
  const section = sectionsOf(subject).find((x) => x.id === 'quiz')!
  return (
    <Routes>
      <Route index element={<QuizOverview section={section} />} />
      <Route path="retry" element={<RetryPage section={section} />} />
      <Route path=":set" element={<SetRoute />} />
      <Route path="*" element={<SetRoute />} />
    </Routes>
  )
}

function SetRoute() {
  const subject = useRequiredSubject()
  const section = sectionsOf(subject).find((x) => x.id === 'quiz')!
  const { set = '', '*': rest = '' } = useParams()
  return <SetPage section={section} setId={set || rest} />
}
