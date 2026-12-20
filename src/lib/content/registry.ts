/**
 * Subject auto-discovery (DESIGN §3.3). Adding `src/subjects/<id>/subject.config.ts` makes the subject
 * appear in the sidebar, Home and routes. Configs are tiny and eager; all content is lazy.
 */
import { daysBetween, today } from '@/lib/dates'
import { SubjectConfigSchema } from './schemas'
import type { SubjectConfig } from './subject'

const configs = import.meta.glob<SubjectConfig>('/src/subjects/*/subject.config.ts', { eager: true, import: 'default' })

function load(): SubjectConfig[] {
  const out: SubjectConfig[] = []
  for (const [path, cfg] of Object.entries(configs)) {
    const folder = path.split('/')[3]
    const { widgets, ...data } = cfg
    const parsed = SubjectConfigSchema.safeParse(data)
    if (!parsed.success) {
      // validate catches this at build time; at runtime skip the subject instead of crashing the hub
      console.error(`Study Hub: ${path} is invalid`, parsed.error.issues)
      continue
    }
    if (parsed.data.id !== folder) {
      console.error(`Study Hub: ${path} has id "${parsed.data.id}" but lives in folder "${folder}"`)
      continue
    }
    out.push({ ...parsed.data, widgets })
  }
  return out
}

export const SUBJECTS: SubjectConfig[] = load()

export const findSubject = (id: string | undefined) => SUBJECTS.find((s) => s.id === id)

/** The date that drives the countdown: exam (course) or target (skill). */
export const deadlineOf = (s: SubjectConfig) => (s.type === 'course' ? s.examDate : s.targetDate)

export function daysLeft(s: SubjectConfig, on = today()): number | undefined {
  const d = deadlineOf(s)
  return d ? daysBetween(on, d) : undefined
}

/** Sidebar / Home order: nearest deadline first, undated next, archived last. */
export function rankedSubjects(list = SUBJECTS, on = today()): SubjectConfig[] {
  const key = (s: SubjectConfig) => {
    if (s.archived) return [2, 0]
    const d = daysLeft(s, on)
    return d === undefined || d < 0 ? [1, 0] : [0, d]
  }
  return [...list].sort((a, b) => {
    const [ga, da] = key(a)
    const [gb, db] = key(b)
    return ga - gb || da - db || a.title.localeCompare(b.title)
  })
}

/** "Course · Final" / "Skill · Target 600+" (just "Skill" when the countdown already shows the goal: no date) */
export const subjectKind = (s: SubjectConfig) =>
  s.type === 'course' ? `Course · ${s.examLabel}` : s.targetDate && s.goal ? `Skill · ${s.goal.label}` : 'Skill'
