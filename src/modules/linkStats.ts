/**
 * Marks for links (DESIGN §5.6), in `<subject>/links`:
 *   `o:<link id>` = { at }  opened (an external site opened, or a video played in the site's player)
 *   `d:<link id>` = { at }  marked done by hand ("Mark done")
 * Recorded by any page that shows a link (Links, Roadmap, Home). Whether a link is *done* is worked out in
 * links/stats.ts from these marks and the linked quiz.
 */
import type { SubjectConfig } from '@/lib/content/subject'
import { store, type Namespace } from '@/lib/store'

interface Mark {
  at: string
}

export const linksNs = (subjectId: string) => `${subjectId}/links` as Namespace
const marks = (subjectId: string, prefix: 'o:' | 'd:') => new Map(store.list<Mark>(linksNs(subjectId), prefix).map(([k, v]) => [k.slice(2), v.at]))

/** link id → when it was first opened */
export const linksOpenedAt = (subject: SubjectConfig) => marks(subject.id, 'o:')
export const linksOpened = (subject: SubjectConfig) => new Set(linksOpenedAt(subject).keys())
/** link id → when it was marked done by hand */
export const linksMarkedDone = (subject: SubjectConfig) => marks(subject.id, 'd:')

export function markLinkOpened(subjectId: string, linkId: string) {
  if (!store.get(linksNs(subjectId), `o:${linkId}`)) store.set<Mark>(linksNs(subjectId), `o:${linkId}`, { at: new Date().toISOString() })
}
/** "Mark done" (true) / undo it (false) */
export function markLinkDone(subjectId: string, linkId: string, done: boolean) {
  if (done) store.set<Mark>(linksNs(subjectId), `d:${linkId}`, { at: new Date().toISOString() })
  else store.delete(linksNs(subjectId), `d:${linkId}`)
}
