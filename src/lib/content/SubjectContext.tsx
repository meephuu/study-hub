import { createContext, useContext } from 'react'
import type { SubjectConfig } from './subject'

/** The subject the current page belongs to (null on Home / Settings). Figure, FloatingPanel and modules read it. */
export const SubjectContext = createContext<SubjectConfig | null>(null)

export const useSubject = () => useContext(SubjectContext)

/** For pages that only exist inside a subject. */
export function useRequiredSubject(): SubjectConfig {
  const s = useContext(SubjectContext)
  if (!s) throw new Error('useRequiredSubject() used outside a subject route')
  return s
}
