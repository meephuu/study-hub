/**
 * Content schemas (docs/DESIGN.md §4). One zod schema per content file type gives the TS types,
 * the runtime checks and `npm run validate`.
 */
import { z } from 'zod'
import type { Hex as HexT } from '@/styles/themes'

/* ---------------- shared ---------------- */

export const RESERVED_IDS = ['settings', 'dashboard', 'about', 'api', 'assets', 'login', 'kitchen-sink', 'gallery', 'collection'] as const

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

/* ---------------- chapter frontmatter (§4.1) ---------------- */

export const ChapterFrontmatterSchema = z
  .object({
    id: Id,
    /** badge: number for lessons, letter for extras ('C'), or a lecture number like 8 */
    no: z.union([z.number().int().min(0), z.string().min(1).max(3)]),
    group: z.enum(['lesson', 'extra']),
    title: z.string().min(1),
    subtitle: z.string().min(1),
    blurb: z.string().optional(),
    lang: Lang.optional(),
    /** one hex, or a pastel highlighter band + a dark ink for text on white (styles/themes.ts ChapterAccent) */
    accent: z.union([Hex, z.object({ band: Hex, ink: Hex }).strict()]).optional(),
    sources: z.array(SourceRef).optional(),
    /** estimated reading time (plan generator) */
    minutes: z.number().int().min(1).max(240),
    /** draft shows as "Coming soon" */
    status: z.enum(['draft', 'ready']),
  })
  .strict()
export type ChapterFrontmatter = z.infer<typeof ChapterFrontmatterSchema>

/* ---------------- quiz set (§4.2) ---------------- */

/** an 11-character YouTube video id */
export const YouTubeId = z.string().regex(/^[A-Za-z0-9_-]{11}$/, 'must be an 11-character YouTube video id')
/** `start` (seconds into the set's or link's video) becomes a replay button on the question */
const Media = z
  .object({ audio: z.string().optional(), youtube: YouTubeId.optional(), start: z.number().min(0).optional() })
  .strict()
/** a whole set's video, so a set opened on its own can show the same player */
const SetMedia = z.object({ youtube: YouTubeId, start: z.number().int().min(0).optional() }).strict()
const QuizImage = z.object({ src: z.string().min(1), alt: z.string().min(1), after: z.enum(['prompt', 'choices']).optional() }).strict()
const Difficulty = z.union([z.literal(1), z.literal(2), z.literal(3)])
const ToeicPart = z.number().int().min(1).max(7)

export const QuestionSchema = z
  .object({
    id: Id,
    prompt: z.string().min(1),
    choices: z.array(z.string().min(1)).min(2).max(12),
    /** indexes into choices; several = several accepted */
    answer: z.array(z.number().int().min(0)).min(1),
    explanation: z.string().min(1),
    passage: Id.optional(),
    images: z.array(QuizImage).optional(),
    tags: z.array(z.string().min(1)).optional(),
    difficulty: Difficulty.optional(),
    toeicPart: ToeicPart.optional(),
    section: z.string().optional(),
    media: Media.optional(),
  })
  .strict()

export const PassageSchema = z
  .object({ id: Id, title: z.string().optional(), text: z.string().min(1), images: z.array(QuizImage).optional() })
  .strict()

export const QuizSetSchema = z
  .object({
    id: Id,
    title: z.string().min(1),
    topic: z.string().optional(),
    toeicPart: ToeicPart.optional(),
    section: z.string().optional(),
    /** optional link back to the chapter this set belongs to */
    chapter: Id.optional(),
    status: z.enum(['draft', 'ready']).optional(),
    /** 'answer-sheet': a compact A–D grid checked at the end (for practice-test videos); default 'questions' */
    kind: z.enum(['questions', 'answer-sheet']).optional(),
    media: SetMedia.optional(),
    sources: z.array(SourceRef).optional(),
    passages: z.array(PassageSchema).optional(),
    questions: z.array(QuestionSchema).min(1),
  })
  .strict()
export type QuizSet = z.infer<typeof QuizSetSchema>
export type Question = z.infer<typeof QuestionSchema>

/* ---------------- flashcard deck (§4.3) ---------------- */

export const POS = ['noun', 'verb', 'adjective', 'adverb', 'preposition', 'conjunction', 'phrase', 'phrasal-verb', 'collocation'] as const

export const CardSchema = z
  .object({
    id: Id,
    front: z.string().min(1),
    back: z.string().min(1),
    meaningTh: z.string().optional(),
    pos: z.enum(POS).optional(),
    ipa: z.string().optional(),
    example: z.string().optional(),
    exampleTh: z.string().optional(),
    notes: z.string().optional(),
    tags: z.array(z.string().min(1)).optional(),
    source: SourceRef.optional(),
  })
  .strict()

export const DeckSchema = z
  .object({
    id: Id,
    title: z.string().min(1),
    lang: Lang,
    newPerDay: z.number().int().min(0).max(200).optional(),
    tags: z.array(z.string().min(1)).optional(),
    status: z.enum(['draft', 'ready']).optional(),
    sources: z.array(SourceRef).optional(),
    cards: z.array(CardSchema).min(1),
  })
  .strict()
export type Deck = z.infer<typeof DeckSchema>
export type Card = z.infer<typeof CardSchema>

/* ---------------- roadmap (§4.4) ---------------- */

export const RoadmapLinkSchema = z.union([
  z.object({ chapter: Id }).strict(),
  z.object({ quiz: Id, minScore: z.number().min(0).max(1).optional() }).strict(),
  z.object({ deck: Id, learned: z.number().min(0).max(1).optional() }).strict(),
  z.object({ link: Id }).strict(),
])

export const RoadmapSchema = z
  .object({
    stages: z
      .array(
        z
          .object({
            id: Id,
            title: z.string().min(1),
            goal: z.string().optional(),
            topics: z
              .array(
                z
                  .object({
                    id: Id,
                    title: z.string().min(1),
                    hours: z.number().min(0).max(200),
                    notes: z.string().optional(),
                    links: z.array(RoadmapLinkSchema),
                  })
                  .strict(),
              )
              .min(1),
          })
          .strict(),
      )
      .min(1),
  })
  .strict()
export type Roadmap = z.infer<typeof RoadmapSchema>
export type RoadmapLink = z.infer<typeof RoadmapLinkSchema>

/* ---------------- links (§4.5) ---------------- */

export const LinkSectionSchema = z
  .object({
    id: Id,
    title: z.string().min(1),
    /** short label for the filter chip (default: title) */
    short: z.string().min(1).max(24).optional(),
    /** Markdown, shown folded under the section title (a strategy block) */
    intro: z.string().min(1).optional(),
    /** title of the folded intro (default "How it works") */
    introTitle: z.string().min(1).optional(),
    /** links with one of these tags also show under this section's chip */
    tags: z.array(Id).optional(),
    sources: z.array(SourceRef).optional(),
  })
  .strict()

export const LinksSchema = z
  .object({
    /** groups in this order; with `sections`, every link's `section` must name one */
    sections: z.array(LinkSectionSchema).optional(),
    /** chip labels for tags (default: the tag id in words) */
    tags: z.array(z.object({ id: Id, label: z.string().min(1).max(24) }).strict()).optional(),
    links: z.array(
      z
        .object({
          id: Id,
          title: z.string().min(1),
          url: z.string().url().startsWith('https://'),
          kind: z.enum(['youtube', 'article', 'official', 'tool', 'site', 'other']),
          section: z.string().optional(),
          minutes: z.number().int().min(1).optional(),
          /** required: every link is opened and checked before it is added */
          checkedAt: IsoDay,
          channel: z.string().optional(),
          note: z.string().optional(),
          /** a second line under the title, e.g. a course code */
          subtitle: z.string().optional(),
          /** the card's tab colour */
          color: Hex.optional(),
          /** a day that belongs to the link (an exam), shown as a date only, with `dateLabel` before it */
          date: IsoDay.optional(),
          dateLabel: z.string().optional(),
          /** preview picture under public/, e.g. /links/<subject>/<id>.webp (taken by `npm run shots:links`) */
          image: z.string().regex(/^\/[a-z0-9/_.-]+\.(webp|png|jpg)$/).optional(),
          /** filter chips */
          tags: z.array(Id).optional(),
          /** plays inside the site on the video page /:subject/links/:id; `id` must match the url */
          youtube: z.object({ id: YouTubeId, start: z.number().int().min(0).optional() }).strict().optional(),
          /** a quiz set of this subject shown beside the video */
          quiz: Id.optional(),
        })
        .strict(),
    ),
  })
  .strict()
export type Links = z.infer<typeof LinksSchema>
export type LinkSection = z.infer<typeof LinkSectionSchema>

/* ---------------- retired ids (§4.6) ---------------- */

/** `retired.json`: ids that were removed on purpose, so the id-stability check lets them go. Never reuse them. */
export const RetiredSchema = z
  .object({
    retired: z.array(
      z
        .object({
          /** 'chapter:l2-x', 'quiz:part5-1', 'question:part5-1/q03', 'deck:vocab-office', 'card:vocab-office/agenda', 'stage:…', 'topic:…', 'link:…' */
          id: z.string().regex(/^(chapter|quiz|question|deck|card|stage|topic|link):[a-z0-9/-]+$/),
          at: IsoDay,
          why: z.string().min(1),
        })
        .strict(),
    ),
  })
  .strict()

/* ---------------- progress file (§6.4) ---------------- */

const StoredRecordSchema = z.object({ v: z.unknown(), u: z.string(), d: z.literal(true).optional() })
const LogRecordSchema = z.object({ id: z.string(), at: z.string(), device: z.string(), entry: z.unknown() })

export const ProgressFileSchema = z.object({
  app: z.literal('study-hub'),
  format: z.literal(1),
  exportedAt: z.string(),
  deviceId: z.string(),
  namespaces: z.record(
    z.string().regex(/^[^/]+\/[^/]+$/),
    z.object({
      schema: z.number().int().min(1),
      records: z.record(z.string(), StoredRecordSchema),
      logs: z.record(z.string(), z.array(LogRecordSchema)),
    }),
  ),
})
