/**
 * The Study plan's data (DESIGN §5.5). Saves in `<subject>/plan`:
 * - `plan` = PlanRecord (the generated days, Phu's edits, the settings and the roadmap it was built from)
 * - `t:<task id>` = { done?, doneAt?, skipped? } — a manual tick or "Skip"
 * Tasks linked to a chapter, quiz, deck or link tick themselves from the other modules' stats().
 */
import { indexOf } from '@/lib/content/contentIndex'
import { deadlineOf } from '@/lib/content/registry'
import type { SubjectConfig } from '@/lib/content/subject'
import { addDays, daysBetween, type IsoDay, type Weekday } from '@/lib/dates'
import { store } from '@/lib/store'
import { sectionsOf } from '@/modules/registry'
import { DEFAULT_NEW_PER_DAY } from '../flashcards/srs'
import { roadmapKey } from '../roadmap/completion'
import { planNs, type SubjectProgress } from '../stats'
import { buildWork, generatePlan, type PlanResult, type Task, type WorkInput } from './generate'

export interface PlanSettings {
  minutesPerDay: number
  days: Weekday[]
}
export interface PlanRecord {
  generatedAt: string
  settings: PlanSettings
  roadmapKey: string
  deadline?: IsoDay
  days: Record<IsoDay, Task[]>
  /** days Phu changed: "Rebuild plan" can keep them */
  edited: IsoDay[]
  fit: Pick<PlanResult, 'fits' | 'needMinutesPerDay' | 'finish' | 'bufferFrom' | 'deadlinePassed'> & { unscheduled: number; workMinutes: number; workDays: number; /** study days up to the finish */ busyDays: number }
}
export interface TaskMark {
  done?: boolean
  doneAt?: string
  skipped?: true
}

const PLAN = 'plan'
export const getPlan = (subjectId: string) => store.get<PlanRecord>(planNs(subjectId), PLAN)
const savePlan = (subjectId: string, p: PlanRecord) => store.set(planNs(subjectId), PLAN, p)
export const marksOf = (subjectId: string) => new Map(store.list<TaskMark>(planNs(subjectId), 't:').map(([k, v]) => [k.slice(2), v]))

export const defaultSettings = (subject: SubjectConfig): PlanSettings => ({ minutesPerDay: subject.study.minutesPerDay, days: [...subject.study.days] })

/** The generator's input, from the content index and the modules' stats. */
export function workInput(subject: SubjectConfig, p: SubjectProgress): WorkInput {
  const idx = indexOf(subject.id)
  const subjectNew = subject.flashcards?.newPerDay ?? DEFAULT_NEW_PER_DAY
  return {
    topics: p.roadmap
      ? p.roadmap.stages.flatMap((st) => st.topics.map((t) => ({ id: t.id, title: t.title, hours: t.hours, done: t.done, links: t.links.map((l) => ({ kind: l.kind, ref: l.ref, met: l.met })) })))
      : null,
    chapters: idx.chapters.map((c) => ({ id: c.id, title: c.title, minutes: c.minutes, read: p.summary.read.has(c.id) })),
    sets: idx.quiz.map((x) => ({ id: x.id, title: x.title, questions: x.questions })),
    decks: idx.decks.map((d) => ({ id: d.id, title: d.title, newPerDay: Math.min(d.newPerDay ?? subjectNew, subjectNew), unseen: p.flash.unseen.get(d.id) ?? 0 })),
    links: idx.links.map((l) => ({ id: l.id, title: l.title, minutes: l.minutes })),
  }
}

/** Build (or rebuild) the plan from `start`. `keepEdited`: days Phu edited from `start` on stay as they are. */
export function buildPlan(subject: SubjectConfig, p: SubjectProgress, settings: PlanSettings, keepEdited: boolean): PlanRecord {
  const old = getPlan(subject.id)
  const start = p.day
  const keep: Record<IsoDay, Task[]> = {}
  if (keepEdited && old) for (const d of old.edited) if (daysBetween(start, d) >= 0 && old.days[d]) keep[d] = old.days[d]
  const work = buildWork(workInput(subject, p))
  const deadline = deadlineOf(subject)
  const r = generatePlan({ work, start, deadline, minutesPerDay: settings.minutesPerDay, days: settings.days, forecast: p.flash.forecast, forecastFrom: p.day, keep })
  // past days stay as they were (their ticks and slips belong to them)
  const past: Record<IsoDay, Task[]> = {}
  if (old) for (const [d, ts] of Object.entries(old.days)) if (daysBetween(d, start) > 0) past[d] = ts
  const rec: PlanRecord = {
    generatedAt: new Date().toISOString(),
    settings,
    roadmapKey: roadmapKey(indexOf(subject.id).roadmap),
    deadline,
    days: { ...past, ...r.days },
    edited: Object.keys(keep),
    fit: {
      fits: r.fits,
      needMinutesPerDay: r.needMinutesPerDay,
      finish: r.finish,
      bufferFrom: r.bufferFrom,
      deadlinePassed: r.deadlinePassed,
      unscheduled: r.unscheduled.length,
      workMinutes: work.reduce((a, w) => a + w.minutes, 0),
      workDays: r.workDays.length,
      busyDays: r.finish ? r.workDays.filter((d) => daysBetween(d, r.finish!) >= 0).length : 0,
    },
  }
  savePlan(subject.id, rec)
  return rec
}

/* ---------------- ticks ---------------- */

/** Ticked by itself from the modules' stats (undefined = can't tell, only a manual tick counts). */
export function autoDone(t: Task, day: IsoDay, p: SubjectProgress): boolean | undefined {
  switch (t.kind) {
    case 'chapter':
      return p.summary.read.has(t.ref!)
    case 'quiz': {
      const s = p.quiz.sets.get(t.ref!)
      return !!s && s.total > 0 && s.answered === s.total
    }
    case 'deck-new':
      return (p.flash.newByDayDeck.get(`${day}|${t.ref}`) ?? 0) >= (t.count ?? 1) || (p.flash.unseen.get(t.ref!) ?? 1) === 0
    case 'link':
      return p.opened.has(t.ref!)
    case 'review':
      if (day === p.day) return p.flash.due.review + p.flash.due.learning === 0
      return (p.flash.gradedByDay.get(day) ?? 0) > 0
    default:
      return undefined
  }
}

export type TaskState = 'done' | 'open' | 'skipped'
export function taskState(t: Task, day: IsoDay, p: SubjectProgress, marks: Map<string, TaskMark>): TaskState {
  const m = marks.get(t.id)
  if (m?.skipped) return 'skipped'
  if (m?.done !== undefined) return m.done ? 'done' : 'open'
  return autoDone(t, day, p) ? 'done' : 'open'
}

/** Unfinished tasks from past days (reviews don't slip: due cards simply stay due). */
export function slipped(plan: PlanRecord, p: SubjectProgress, marks: Map<string, TaskMark>): { day: IsoDay; task: Task }[] {
  const out: { day: IsoDay; task: Task }[] = []
  for (const [day, ts] of Object.entries(plan.days).sort(([a], [b]) => a.localeCompare(b))) {
    if (daysBetween(day, p.day) <= 0) continue
    for (const t of ts) if (t.kind !== 'review' && taskState(t, day, p, marks) === 'open') out.push({ day, task: t })
  }
  return out
}

/* ---------------- edits ---------------- */

export function setMark(subjectId: string, taskId: string, m: TaskMark | undefined) {
  if (m === undefined) store.delete(planNs(subjectId), `t:${taskId}`)
  else store.set(planNs(subjectId), `t:${taskId}`, m)
}

function edit(subjectId: string, fn: (days: Record<IsoDay, Task[]>) => IsoDay[]) {
  const plan = getPlan(subjectId)
  if (!plan) return
  const days = structuredClone(plan.days)
  const touched = fn(days)
  for (const d of Object.keys(days)) if (days[d].length === 0) delete days[d]
  savePlan(subjectId, { ...plan, days, edited: [...new Set([...plan.edited, ...touched])] })
}

export function moveTasks(subjectId: string, items: { day: IsoDay; taskId: string }[], to: IsoDay) {
  edit(subjectId, (days) => {
    const touched = new Set<IsoDay>([to])
    for (const { day, taskId } of items) {
      const i = (days[day] ?? []).findIndex((t) => t.id === taskId)
      if (i < 0) continue
      const [t] = days[day].splice(i, 1)
      // a moved task keeps its id (its tick moves with it); avoid a clash on the target day
      const id = (days[to] ?? []).some((x) => x.id === t.id) ? `${t.id}~${Date.now()}` : t.id
      ;(days[to] ??= []).push({ ...t, id })
      if (daysBetween(day, to) !== 0) touched.add(day)
    }
    return [...touched]
  })
}

export function deleteTask(subjectId: string, day: IsoDay, taskId: string) {
  edit(subjectId, (days) => {
    days[day] = (days[day] ?? []).filter((t) => t.id !== taskId)
    return [day]
  })
}

export function setMinutes(subjectId: string, day: IsoDay, taskId: string, minutes: number) {
  edit(subjectId, (days) => {
    days[day] = (days[day] ?? []).map((t) => (t.id === taskId ? { ...t, minutes } : t))
    return [day]
  })
}

export function addCustom(subjectId: string, day: IsoDay, title: string, minutes: number) {
  edit(subjectId, (days) => {
    ;(days[day] ??= []).push({ id: `${day}/custom/c${Date.now().toString(36)}`, kind: 'custom', title, minutes })
    return [day]
  })
}

/** Where a task opens. */
export function taskTarget(subject: SubjectConfig, t: Task): { to?: string; href?: string } {
  const sec = (id: string) => sectionsOf(subject).find((x) => x.id === id)?.to
  switch (t.kind) {
    case 'chapter':
      return { to: sec('summary') && `${sec('summary')}/${t.ref}` }
    case 'quiz':
      return { to: sec('quiz') && `${sec('quiz')}/${t.ref}` }
    case 'deck-new':
      return { to: sec('flashcards') && `${sec('flashcards')}/review?deck=${encodeURIComponent(t.ref!)}` }
    case 'review':
      return { to: sec('flashcards') && `${sec('flashcards')}/review` }
    case 'link':
      return { href: indexOf(subject.id).links.find((l) => l.id === t.ref)?.url }
    default:
      return { to: t.topic ? sec('roadmap') : undefined }
  }
}

export const nextDays = (from: IsoDay, n: number) => Array.from({ length: n }, (_, i) => addDays(from, i))
