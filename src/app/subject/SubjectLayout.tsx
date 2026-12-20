import { useEffect, useLayoutEffect } from 'react'
import { Outlet, useLocation, useParams } from 'react-router'
import { findSubject } from '@/lib/content/registry'
import { SubjectContext } from '@/lib/content/SubjectContext'
import { store } from '@/lib/store'
import { applyChapterAccent } from '@/styles/themes'
import { NotFound } from '../pages/NotFound'
import { NAV_NS } from '../ui'

/** `/:subject/*` – provides the subject, its colours on <html>, and remembers the last path per subject. */
export function SubjectLayout() {
  const { subjectId } = useParams()
  const { pathname } = useLocation()
  const subject = findSubject(subjectId)

  // before paint, so the first frame already has the subject's colours (portals and fixed bars included)
  useLayoutEffect(() => {
    if (!subject) return
    const root = document.documentElement
    root.dataset.subject = subject.id
    return () => {
      delete root.dataset.subject
      applyChapterAccent(undefined)
    }
  }, [subject])

  useEffect(() => {
    if (subject) store.set(NAV_NS, `last:${subject.id}`, pathname)
  }, [subject, pathname])

  if (!subject) return <NotFound />
  return (
    <SubjectContext.Provider value={subject}>
      <Outlet />
    </SubjectContext.Provider>
  )
}
