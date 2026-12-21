/** "Opened" marks for external links (DESIGN §5.6): `<subject>/links` → `o:<link id>` = { at }. Recorded by any
 * page that shows a link (Roadmap now, the Links module later). */
import type { SubjectConfig } from '@/lib/content/subject'
import { store, type Namespace } from '@/lib/store'

const ns = (subjectId: string) => `${subjectId}/links` as Namespace
export const linksOpened = (subject: SubjectConfig) => new Set(store.list(ns(subject.id), 'o:').map(([k]) => k.slice(2)))
export function markLinkOpened(subjectId: string, linkId: string) {
  if (!store.get(ns(subjectId), `o:${linkId}`)) store.set(ns(subjectId), `o:${linkId}`, { at: new Date().toISOString() })
}
