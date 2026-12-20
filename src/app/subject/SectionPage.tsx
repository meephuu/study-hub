import { Suspense } from 'react'
import { Navigate, useParams } from 'react-router'
import { ComingSoon } from '@/components/layout/ComingSoon'
import { useRequiredSubject } from '@/lib/content/SubjectContext'
import { MODULES, sectionsOf } from '@/modules/registry'
import { MODULE_BLURBS, MODULE_PAGES } from '@/modules/pages'
import { usePageTitle } from '../title'

/** `/:subject` (overview) and `/:subject/:section/*`: picks the module page, or explains why there is none. */
export function SectionPage({ index = false }: { index?: boolean }) {
  const subject = useRequiredSubject()
  const { section: seg } = useParams()
  const sections = sectionsOf(subject)
  const section = index ? sections.find((s) => s.path === '') : sections.find((s) => s.path === seg)

  // each subject picks its own sections; without an Overview, the subject's page is its first section
  if (index && !section && sections[0]) return <Navigate to={sections[0].to} replace />

  if (!section) {
    const known = Object.values(MODULES).find((m) => m.path === seg && m.path !== '')
    return <NotInSubject label={known?.label ?? seg ?? ''} known={!!known} />
  }

  const Page = MODULE_PAGES[section.id]
  if (!Page) return <SoonPage title={section.title} id={section.id} />
  return (
    <Suspense fallback={<p className="small">Loading…</p>}>
      <Page />
    </Suspense>
  )
}

function SoonPage({ title, id }: { title: string; id: keyof typeof MODULE_BLURBS }) {
  const subject = useRequiredSubject()
  usePageTitle(title, subject.shortTitle)
  return (
    <>
      <h1 style={{ margin: 0, fontSize: 'var(--step-4)', fontWeight: 500, letterSpacing: '-0.015em' }}>{title}</h1>
      <ComingSoon back={{ to: `/${subject.id}`, label: `Back to ${subject.shortTitle}` }}>{MODULE_BLURBS[id]}</ComingSoon>
    </>
  )
}

function NotInSubject({ label, known }: { label: string; known: boolean }) {
  const subject = useRequiredSubject()
  usePageTitle('Not found', subject.shortTitle)
  return (
    <ComingSoon title={known ? `${subject.shortTitle} has no ${label}` : 'Page not found'} back={{ to: `/${subject.id}`, label: `Back to ${subject.shortTitle}` }}>
      {known ? `${label} isn't turned on for this subject.` : `There is no "${label}" section in ${subject.title}.`}
    </ComingSoon>
  )
}
