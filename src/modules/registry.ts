/**
 * The shared modules a subject can turn on (DESIGN §3.5). Menu metadata lives here; each module's
 * routes and today()/stats() are added by its own folder as it is built (M3–M6).
 */
import type { IconName } from '@/components/ui/Icon'
import type { ModuleIdT } from '@/lib/content/schemas'
import type { SubjectConfig } from '@/lib/content/subject'

export interface ModuleMeta {
  id: ModuleIdT
  /** default menu label (a subject may rename it, e.g. Summary → "Guide") */
  label: string
  /** bottom-tab label on phones */
  short: string
  icon: IconName
  /** URL segment under /:subject ('' = the subject's index page) */
  path: string
  /** store namespace suffix: <subject>/<namespace> */
  namespace: string
  /** version of the records this module saves; bump it with a migration (src/app/storeSchemas.ts) */
  schema: number
}

export const MODULES: Record<ModuleIdT, ModuleMeta> = {
  overview: { id: 'overview', label: 'Overview', short: 'Overview', icon: 'overview', path: '', namespace: 'overview', schema: 1 },
  summary: { id: 'summary', label: 'Summary', short: 'Summary', icon: 'guide', path: 'summary', namespace: 'summary', schema: 1 },
  quiz: { id: 'quiz', label: 'Quiz', short: 'Quiz', icon: 'quiz', path: 'quiz', namespace: 'quiz', schema: 1 },
  flashcards: { id: 'flashcards', label: 'Flashcards', short: 'Cards', icon: 'cards', path: 'flashcards', namespace: 'flashcards', schema: 1 },
  roadmap: { id: 'roadmap', label: 'Roadmap', short: 'Roadmap', icon: 'roadmap', path: 'roadmap', namespace: 'roadmap', schema: 1 },
  plan: { id: 'plan', label: 'Study plan', short: 'Plan', icon: 'plan', path: 'plan', namespace: 'plan', schema: 1 },
  links: { id: 'links', label: 'Resources', short: 'Videos', icon: 'links', path: 'links', namespace: 'links', schema: 1 },
}

export interface Section extends ModuleMeta {
  /** label after the subject's rename */
  title: string
  /** absolute URL */
  to: string
}

/** A subject's menu: its modules in config order, with its own labels. */
export function sectionsOf(subject: SubjectConfig): Section[] {
  return subject.modules.map(({ module, label }) => {
    const m = MODULES[module]
    const title = label ?? m.label
    return {
      ...m,
      title,
      short: label && label.length <= 9 ? label : m.short,
      to: m.path ? `/${subject.id}/${m.path}` : `/${subject.id}`,
    }
  })
}

/** Which section a pathname is in ('/toeic/quiz/part5' → quiz). */
export function sectionFromPath(subject: SubjectConfig, pathname: string): Section | undefined {
  const seg = pathname.split('/')[2] ?? ''
  return sectionsOf(subject).find((s) => s.path === seg)
}
