/**
 * Content schemas (docs/DESIGN.md §4). One zod schema per content file type gives the TS types,
 * the runtime checks and `npm run validate`.
 */
import { z } from 'zod'
import type { Hex as HexT } from '@/styles/themes'

/* ---------------- shared ---------------- */

export const RESERVED_IDS = ['settings', 'dashboard', 'about', 'api', 'assets', 'login', 'kitchen-sink'] as const

export const Id = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'must be kebab-case (a-z, 0-9, single dashes)')
const Hex = z
  .string()
  .regex(/^#[0-9a-fA-F]{6}$/, 'must be a #rrggbb hex colour')
  .transform((s) => s as HexT)
const IsoDay = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'must be YYYY-MM-DD')
  .refine((s) => new Date(s + 'T00:00:00Z').toISOString().slice(0, 10) === s, 'is not a real date')
export const Lang = z.enum(['th', 'en'])
export const Weekday = z.enum(['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'])

export const MODULE_IDS = ['overview', 'summary', 'quiz', 'flashcards', 'roadmap', 'plan', 'links'] as const
export const ModuleId = z.enum(MODULE_IDS)

/** A reference from content to one of the subject's sources: { ref: 'ets-lr', at: 'page 4' } */
export const SourceRef = z.object({ ref: Id, at: z.string().optional() }).strict()

/* ---------------- subject config (§3.2) ---------------- */

export const SourceSchema = z
  .object({
    id: Id,
    title: z.string().min(1),
    publisher: z.string().optional(),
    url: z.string().url().optional(),
    /** when the source was last opened and checked */
    checkedAt: IsoDay.optional(),
    note: z.string().optional(),
  })
  .strict()

export const SubjectConfigSchema = z
  .object({
    id: Id.refine((s) => !(RESERVED_IDS as readonly string[]).includes(s), 'is a reserved word'),
    title: z.string().min(1),
    shortTitle: z.string().min(1).max(24),
    type: z.enum(['course', 'skill']),
    lang: Lang,
    colors: z.object({ band: Hex, name: Hex, ink: Hex, inkDark: Hex.optional() }).strict(),
    /** skill: what the subject aims for */
    goal: z
      .object({
        label: z.string().min(1),
        score: z.number().optional(),
        scale: z.object({ min: z.number(), max: z.number() }).optional(),
      })
      .strict()
      .optional(),
    /** skill: optional target date */
    targetDate: IsoDay.optional(),
    /** course: exam date and label ("Midterm", "Final") */
    examDate: IsoDay.optional(),
    examLabel: z.string().optional(),
    study: z
      .object({
        minutesPerDay: z.number().int().min(5).max(600),
        days: z.array(Weekday).min(1),
      })
      .strict(),
    /** menu order = array order; the phone bottom bar takes the first 4 */
    modules: z.array(z.object({ module: ModuleId, label: z.string().optional() }).strict()).min(1),
    sources: z.array(SourceSchema),
    summary: z
      .object({ lessonsHeading: z.string().optional(), extrasHeading: z.string().optional() })
      .strict()
      .optional(),
    flashcards: z.object({ newPerDay: z.number().int().min(0).optional() }).strict().optional(),
    style: z
      .object({
        prose: z.enum(['plain', 'highlighter']).optional(),
        display: z.string().optional(),
      })
      .strict()
      .optional(),
    /** hides the subject from the countdown list (old courses after their exam) */
    archived: z.boolean().optional(),
    /** content in this subject is still a sample; shown as a note on the overview */
    sample: z.boolean().optional(),
  })
  .strict()
  .superRefine((c, ctx) => {
    if (c.type === 'course') {
      if (!c.examDate) ctx.addIssue({ code: 'custom', path: ['examDate'], message: 'a course needs examDate' })
      if (!c.examLabel) ctx.addIssue({ code: 'custom', path: ['examLabel'], message: 'a course needs examLabel' })
    }
    if (c.type === 'skill') {
      if (!c.goal) ctx.addIssue({ code: 'custom', path: ['goal'], message: 'a skill needs a goal' })
      if (c.sources.length === 0) ctx.addIssue({ code: 'custom', path: ['sources'], message: 'a skill needs at least one source' })
    }
    const seen = new Set<string>()
    c.modules.forEach((m, i) => {
      if (seen.has(m.module)) ctx.addIssue({ code: 'custom', path: ['modules', i], message: `module ${m.module} listed twice` })
      seen.add(m.module)
    })
    const ids = new Set<string>()
    c.sources.forEach((s, i) => {
      if (ids.has(s.id)) ctx.addIssue({ code: 'custom', path: ['sources', i, 'id'], message: `duplicate source id ${s.id}` })
      ids.add(s.id)
    })
  })

export type SubjectConfigData = z.infer<typeof SubjectConfigSchema>
export type ModuleIdT = z.infer<typeof ModuleId>
