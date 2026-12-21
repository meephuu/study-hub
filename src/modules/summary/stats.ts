/** Summary's public stats (DESIGN §3.5): what other modules (Roadmap, Plan, Home) may ask about chapters. */
import { store } from '@/lib/store'
import type { SubjectConfig } from '@/lib/content/subject'
import { chaptersOf, isOpenable, KEYS, summaryNs, type ReadMark } from './chapters'

export interface SummaryStats {
  read: Set<string>
  /** chapters that can be opened (ready, or drafts in dev) */
  total: number
  readCount: number
  last?: string
}

export function summaryStats(subject: SubjectConfig): SummaryStats {
  const ns = summaryNs(subject.id)
  const read = new Set(store.list<ReadMark>(ns, 'read:').map(([k]) => k.slice(5)))
  const open = chaptersOf(subject).filter(isOpenable)
  return { read, total: open.length, readCount: open.filter((c) => read.has(c.id)).length, last: store.get<string>(ns, KEYS.last) }
}
