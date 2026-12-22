/**
 * Content checks for `npm run validate` (docs/DESIGN.md §4.6). Pure functions over already-read files so
 * they can be unit tested; `scripts/validate.ts` does the file and git IO.
 */
import { questionHash } from './hash'
import { renderBlock } from './quizRender'
import { youtubeIdFromUrl } from '../../src/lib/youtube'
import { parse as parseYaml } from 'yaml'
import type { z } from 'zod'
import {
  ChapterFrontmatterSchema,
  DeckSchema,
  LinksSchema,
  QuizSetSchema,
  RetiredSchema,
  RoadmapSchema,
  SubjectConfigSchema,
  type ChapterFrontmatter,
  type Deck,
  type Links,
  type QuizSet,
  type Roadmap,
  type SubjectConfigData,
} from '../../src/lib/content/schemas'

/* ---------------- input / output shapes ---------------- */

export interface SubjectFiles {
  /** folder name under src/subjects */
  id: string
  /** the subject config's data part (functions removed), or undefined when the folder has none */
  config: unknown
  /** chapters/<name>.mdx → file text */
  chapters: Record<string, string>
  /** quiz/<name>.json → file text */
  quiz: Record<string, string>
  /** decks/<name>.json → file text */
  decks: Record<string, string>
  roadmap?: string
  links?: string
  retired?: string
  /** paths under assets/, e.g. 'slides/l3-p12.jpg' */
  assets: string[]
  /** capitalised names exported by widgets/index.ts as mdxComponents */
  widgetNames: string[]
}

export interface Issue {
  /** 'toeic/quiz/part5-1.json' */
  file: string
  /** 'questions[3].answer' */
  path: string
  message: string
}

export interface ChapterIndex {
  id: string
  no: number | string
  group: 'lesson' | 'extra'
  title: string
  subtitle: string
  blurb?: string
  lang?: 'th' | 'en'
  accent?: string | { band: string; ink: string }
  sources?: { ref: string; at?: string }[]
  minutes: number
  status: 'draft' | 'ready'
}
export interface SubjectIndex {
  chapters: ChapterIndex[]
  quiz: {
    id: string
    title: string
    questions: number
    questionIds: string[]
    questionHashes: string[]
    tags: string[]
    topic?: string
    toeicPart?: number
    chapter?: string
    status: 'draft' | 'ready'
    kind?: 'questions' | 'answer-sheet'
    media?: { youtube: string; start?: number }
  }[]
  decks: { id: string; title: string; newPerDay?: number; cardIds: string[]; status: 'draft' | 'ready' }[]
  roadmap: Roadmap | null
  links: {
    id: string
    title: string
    section?: string
    minutes?: number
    kind: string
    url: string
    subtitle?: string
    note?: string
    color?: string
    date?: string
    dateLabel?: string
    image?: string
    tags?: string[]
    youtube?: { id: string; start?: number }
    quiz?: string
    channel?: string
    checkedAt?: string
  }[]
  /** links.json `sections`, intro rendered to HTML (empty when the file has none) */
  linkSections: { id: string; title: string; short?: string; introTitle?: string; introHtml?: string; tags?: string[]; sources?: { ref: string; at?: string }[] }[]
  /** links.json `tags` (chip labels) */
  linkTags: { id: string; label: string }[]
}
export type ContentIndex = { format: 1; subjects: Record<string, SubjectIndex> }

export interface SubjectResult {
  errors: Issue[]
  warnings: Issue[]
  index: SubjectIndex | null
  /** every forever-id in the subject, as 'kind:id' (see RetiredSchema) */
  ids: Set<string>
}

/* ---------------- helpers ---------------- */

const fmtPath = (p: PropertyKey[]) =>
  p.reduce<string>((acc, k) => (typeof k === 'number' ? `${acc}[${k}]` : acc ? `${acc}.${String(k)}` : String(k)), '')

function zodIssues(file: string, err: z.ZodError, prefix = ''): Issue[] {
  return err.issues.map((i) => ({ file, path: [prefix, fmtPath(i.path)].filter(Boolean).join('.') || '(root)', message: i.message }))
}

function parseJson(file: string, text: string, errors: Issue[]): unknown {
  try {
    return JSON.parse(text)
  } catch (e) {
    errors.push({ file, path: '(file)', message: `not valid JSON: ${(e as Error).message}` })
    return undefined
  }
}

/** Splits `---\nyaml\n---\nbody`. */
export function splitFrontmatter(text: string): { data: unknown; body: string; bodyLine: number } | null {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(text)
  if (!m) return null
  return { data: parseYaml(m[1]), body: text.slice(m[0].length), bodyLine: m[0].split('\n').length }
}

/** Removes code, math and comments so only real JSX tags remain; keeps line breaks for line numbers. */
function blankOut(src: string): string {
  const blank = (s: string) => s.replace(/[^\n]/g, ' ')
  return src
    .replace(/^(```|~~~)[\s\S]*?^\1/gm, blank)
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, blank)
    .replace(/<!--[\s\S]*?-->/g, blank)
    .replace(/\$\$[\s\S]*?\$\$/g, blank)
    .replace(/`[^`\n]*`/g, blank)
    .replace(/(?<!\\)\$[^$\n]+?(?<!\\)\$/g, blank)
}

/** Capitalised JSX tags used in an MDX body, with their 1-based line numbers. */
export function mdxTags(body: string): { name: string; line: number }[] {
  const out: { name: string; line: number }[] = []
  blankOut(body)
    .split('\n')
    .forEach((line, i) => {
      for (const m of line.matchAll(/<([A-Z][A-Za-z0-9]*)(?=[\s/>])/g)) out.push({ name: m[1], line: i + 1 })
    })
  return out
}

/** Names an MDX file imports itself (`import X from`, `import { A, B as C } from`). */
function mdxImports(body: string): Set<string> {
  const names = new Set<string>()
  for (const m of body.matchAll(/^import\s+(.+?)\s+from\s+['"][^'"]+['"]/gm)) {
    const spec = m[1]
    const def = /^([A-Za-z_$][\w$]*)/.exec(spec)
    if (def) names.add(def[1])
    const braces = /\{([^}]*)\}/.exec(spec)
    braces?.[1].split(',').forEach((p) => {
      const n = p.trim().split(/\s+as\s+/).pop()
      if (n) names.add(n)
    })
  }
  return names
}

/** Figure `src` attributes in an MDX body. */
function figureSrcs(body: string): { src: string; line: number }[] {
  const out: { src: string; line: number }[] = []
  blankOut(body)
    .split('\n')
    .forEach((line, i) => {
      for (const m of line.matchAll(/<Figure\b[^>]*?\bsrc=["']([^"']+)["']/g)) out.push({ src: m[1], line: i + 1 })
    })
  return out
}

function quizSetRefs(body: string): { id: string; line: number }[] {
  const out: { id: string; line: number }[] = []
  blankOut(body)
    .split('\n')
    .forEach((line, i) => {
      for (const m of line.matchAll(/<QuizSet\b[^>]*?\bid=["']([^"']+)["']/g)) out.push({ id: m[1], line: i + 1 })
    })
  return out
}

/** Same lookup as the Figure component: relative path or base name, extension optional. */
export function assetExists(assets: string[], src: string): boolean {
  const strip = (s: string) => s.replace(/\.\w+$/, '')
  return assets.some((a) => {
    const base = a.split('/').pop()!
    return a === src || strip(a) === src || base === src || strip(base) === src
  })
}

/* ---------------- the per-subject check ---------------- */

export function checkSubject(s: SubjectFiles, sharedMdxNames: readonly string[]): SubjectResult {
  const errors: Issue[] = []
  const warnings: Issue[] = []
  const ids = new Set<string>()
  const at = (rel: string) => `${s.id}/${rel}`

  /* config */
  const cfgFile = at('subject.config.ts')
  if (s.config === undefined) {
    errors.push({ file: cfgFile, path: '(file)', message: 'missing: every subject folder needs subject.config.ts with a default defineSubject(...) export' })
    return { errors, warnings, index: null, ids }
  }
  const cfgParsed = SubjectConfigSchema.safeParse(s.config)
  if (!cfgParsed.success) {
    errors.push(...zodIssues(cfgFile, cfgParsed.error))
    return { errors, warnings, index: null, ids }
  }
  const cfg: SubjectConfigData = cfgParsed.data
  if (cfg.id !== s.id) errors.push({ file: cfgFile, path: 'id', message: `"${cfg.id}" must equal the folder name "${s.id}"` })
  const sourceIds = new Set(cfg.sources.map((x) => x.id))
  const checkRefs = (file: string, path: string, refs: { ref: string }[] | undefined) =>
    refs?.forEach((r, i) => {
      if (!sourceIds.has(r.ref)) errors.push({ file, path: `${path}[${i}].ref`, message: `"${r.ref}" is not one of the subject's sources (${[...sourceIds].join(', ') || 'none'})` })
    })
  const modules = new Set(cfg.modules.map((m) => m.module))
  const registered = new Set([...sharedMdxNames, ...s.widgetNames])

  /* chapters */
  const chapters: ChapterFrontmatter[] = []
  const quizRefs: { file: string; line: number; id: string }[] = []
  for (const [name, text] of Object.entries(s.chapters).sort(([a], [b]) => a.localeCompare(b))) {
    const file = at(`chapters/${name}.mdx`)
    const fm = splitFrontmatter(text)
    if (!fm) {
      errors.push({ file, path: '(frontmatter)', message: 'missing YAML frontmatter (--- … --- at the top)' })
      continue
    }
    const parsed = ChapterFrontmatterSchema.safeParse(fm.data)
    if (!parsed.success) {
      errors.push(...zodIssues(file, parsed.error, 'frontmatter'))
      continue
    }
    const ch = parsed.data
    if (ch.id !== name) errors.push({ file, path: 'frontmatter.id', message: `"${ch.id}" must equal the file name "${name}"` })
    checkRefs(file, 'frontmatter.sources', ch.sources)
    if (cfg.type === 'skill' && ch.status === 'ready' && !ch.sources?.length)
      warnings.push({ file, path: 'frontmatter.sources', message: 'a ready skill chapter should cite at least one source' })
    const imported = mdxImports(fm.body)
    for (const t of mdxTags(fm.body)) {
      if (!registered.has(t.name) && !imported.has(t.name))
        errors.push({ file, path: `line ${fm.bodyLine + t.line - 1}`, message: `<${t.name}> is not a shared component or one of this subject's widgets (widgets/index.ts → mdxComponents)` })
    }
    for (const f of figureSrcs(fm.body)) {
      if (!assetExists(s.assets, f.src)) errors.push({ file, path: `line ${fm.bodyLine + f.line - 1}`, message: `Figure src "${f.src}" is not in ${s.id}/assets/` })
    }
    for (const r of quizSetRefs(fm.body)) quizRefs.push({ file, line: fm.bodyLine + r.line - 1, id: r.id })
    chapters.push(ch)
    ids.add(`chapter:${ch.id}`)
  }
  dupes(chapters.map((c) => c.id)).forEach((d) => errors.push({ file: at('chapters/'), path: 'id', message: `duplicate chapter id "${d}"` }))

  /* quiz sets */
  const sets: QuizSet[] = []
  for (const [name, text] of Object.entries(s.quiz).sort(([a], [b]) => a.localeCompare(b))) {
    const file = at(`quiz/${name}.json`)
    const raw = parseJson(file, text, errors)
    if (raw === undefined) continue
    const parsed = QuizSetSchema.safeParse(raw)
    if (!parsed.success) {
      errors.push(...zodIssues(file, parsed.error))
      continue
    }
    const set = parsed.data
    if (set.id !== name) errors.push({ file, path: 'id', message: `"${set.id}" must equal the file name "${name}"` })
    if (set.id === 'retry') errors.push({ file, path: 'id', message: '"retry" is reserved (the URL of the retry session)' })
    checkRefs(file, 'sources', set.sources)
    const passageIds = new Set((set.passages ?? []).map((p) => p.id))
    dupes((set.passages ?? []).map((p) => p.id)).forEach((d) => errors.push({ file, path: 'passages', message: `duplicate passage id "${d}"` }))
    dupes(set.questions.map((q) => q.id)).forEach((d) => errors.push({ file, path: 'questions', message: `duplicate question id "${d}"` }))
    set.questions.forEach((q, i) => {
      q.answer.forEach((a) => {
        if (a >= q.choices.length) errors.push({ file, path: `questions[${i}].answer`, message: `index ${a} is outside choices (${q.choices.length})` })
      })
      dupes(q.answer.map(String)).forEach((d) => errors.push({ file, path: `questions[${i}].answer`, message: `answer ${d} listed twice` }))
      dupes(q.choices.map((c) => c.trim())).forEach((d) => errors.push({ file, path: `questions[${i}].choices`, message: `choice "${d}" appears twice` }))
      if (q.passage && !passageIds.has(q.passage)) errors.push({ file, path: `questions[${i}].passage`, message: `"${q.passage}" is not in passages[]` })
      q.images?.forEach((img, j) => {
        if (!assetExists(s.assets, img.src)) errors.push({ file, path: `questions[${i}].images[${j}].src`, message: `"${img.src}" is not in ${s.id}/assets/` })
      })
      ids.add(`question:${set.id}/${q.id}`)
    })
    if (set.kind === 'answer-sheet')
      set.questions.forEach((q, i) => {
        if (q.media?.start === undefined) warnings.push({ file, path: `questions[${i}].media.start`, message: 'an answer-sheet row should say when its question starts (for the replay button)' })
      })
    if (set.media && set.questions.some((q) => q.media?.youtube && q.media.youtube !== set.media!.youtube))
      warnings.push({ file, path: 'questions', message: "a question's media.youtube differs from the set's video; its replay button seeks the set's video" })
    set.passages?.forEach((p, i) =>
      p.images?.forEach((img, j) => {
        if (!assetExists(s.assets, img.src)) errors.push({ file, path: `passages[${i}].images[${j}].src`, message: `"${img.src}" is not in ${s.id}/assets/` })
      }),
    )
    sets.push(set)
    ids.add(`quiz:${set.id}`)
  }

  // <QuizSet id="…" /> in chapters must name a set of this subject
  const setIds = new Set(sets.map((x) => x.id))
  for (const r of quizRefs) if (!setIds.has(r.id)) errors.push({ file: r.file, path: `line ${r.line}`, message: `<QuizSet id="${r.id}"> is not a quiz set of ${s.id}` })

  /* decks */
  const decks: Deck[] = []
  const fronts = new Map<string, string>()
  for (const [name, text] of Object.entries(s.decks).sort(([a], [b]) => a.localeCompare(b))) {
    const file = at(`decks/${name}.json`)
    const raw = parseJson(file, text, errors)
    if (raw === undefined) continue
    const parsed = DeckSchema.safeParse(raw)
    if (!parsed.success) {
      errors.push(...zodIssues(file, parsed.error))
      continue
    }
    const deck = parsed.data
    if (deck.id !== name) errors.push({ file, path: 'id', message: `"${deck.id}" must equal the file name "${name}"` })
    if (deck.id === 'review') errors.push({ file, path: 'id', message: '"review" is reserved (the URL of the review session)' })
    checkRefs(file, 'sources', deck.sources)
    dupes(deck.cards.map((c) => c.id)).forEach((d) => errors.push({ file, path: 'cards', message: `duplicate card id "${d}"` }))
    deck.cards.forEach((c, i) => {
      const key = c.front.trim().toLowerCase()
      const prev = fronts.get(key)
      if (prev) warnings.push({ file, path: `cards[${i}].front`, message: `"${c.front}" is also a card in ${prev}` })
      else fronts.set(key, `${deck.id}/${c.id}`)
      if (c.source) checkRefs(file, `cards[${i}].source`, [c.source])
      ids.add(`card:${deck.id}/${c.id}`)
    })
    decks.push(deck)
    ids.add(`deck:${deck.id}`)
  }

  /* links */
  let links: Links | null = null
  if (s.links !== undefined) {
    const file = at('links.json')
    const raw = parseJson(file, s.links, errors)
    if (raw !== undefined) {
      const parsed = LinksSchema.safeParse(raw)
      if (!parsed.success) errors.push(...zodIssues(file, parsed.error))
      else {
        links = parsed.data
        const L = links
        dupes(L.links.map((l) => l.id)).forEach((d) => errors.push({ file, path: 'links', message: `duplicate link id "${d}"` }))
        dupes((L.sections ?? []).map((x) => x.id)).forEach((d) => errors.push({ file, path: 'sections', message: `duplicate section id "${d}"` }))
        dupes((L.tags ?? []).map((x) => x.id)).forEach((d) => errors.push({ file, path: 'tags', message: `duplicate tag id "${d}"` }))
        L.sections?.forEach((x, i) => checkRefs(file, `sections[${i}].sources`, x.sources))
        const sectionIds = new Set((L.sections ?? []).map((x) => x.id))
        const knownTags = L.tags ? new Set([...L.tags.map((x) => x.id), ...(L.sections ?? []).flatMap((x) => x.tags ?? [])]) : null
        const setById = new Map(sets.map((x) => [x.id, x]))
        L.links.forEach((l, i) => {
          ids.add(`link:${l.id}`)
          if (L.sections) {
            if (!l.section) errors.push({ file, path: `links[${i}].section`, message: `missing: this file has sections, so every link needs one (${[...sectionIds].join(', ')})` })
            else if (!sectionIds.has(l.section)) errors.push({ file, path: `links[${i}].section`, message: `"${l.section}" is not a section id (${[...sectionIds].join(', ')})` })
          }
          l.tags?.forEach((tag, j) => {
            if (knownTags && !knownTags.has(tag)) errors.push({ file, path: `links[${i}].tags[${j}]`, message: `"${tag}" is not in tags[] or a section's tags` })
          })
          if (l.youtube) {
            const fromUrl = youtubeIdFromUrl(l.url)
            if (fromUrl !== l.youtube.id) errors.push({ file, path: `links[${i}].youtube.id`, message: `"${l.youtube.id}" does not match the url (${fromUrl ? `video id "${fromUrl}"` : 'not a YouTube video url'})` })
            if (l.kind !== 'youtube') errors.push({ file, path: `links[${i}].kind`, message: 'a link with `youtube` must have kind "youtube"' })
          }
          if (l.quiz) {
            const qs = setById.get(l.quiz)
            if (!qs) errors.push({ file, path: `links[${i}].quiz`, message: `"${l.quiz}" is not a quiz set of ${s.id}` })
            else {
              if (!l.youtube) warnings.push({ file, path: `links[${i}].quiz`, message: 'a quiz beside a link only shows on the video page, which needs `youtube`' })
              if (qs.media && l.youtube && qs.media.youtube !== l.youtube.id)
                errors.push({ file, path: `links[${i}].quiz`, message: `set "${qs.id}" plays video "${qs.media.youtube}", this link plays "${l.youtube.id}"` })
            }
          }
        })
      }
    }
  }

  /* roadmap */
  let roadmap: Roadmap | null = null
  if (s.roadmap !== undefined) {
    const file = at('roadmap.json')
    const raw = parseJson(file, s.roadmap, errors)
    if (raw !== undefined) {
      const parsed = RoadmapSchema.safeParse(raw)
      if (!parsed.success) errors.push(...zodIssues(file, parsed.error))
      else {
        roadmap = parsed.data
        const have = {
          chapter: new Set(chapters.map((c) => c.id)),
          quiz: new Set(sets.map((x) => x.id)),
          deck: new Set(decks.map((d) => d.id)),
          link: new Set((links?.links ?? []).map((l) => l.id)),
        }
        dupes(roadmap.stages.map((x) => x.id)).forEach((d) => errors.push({ file, path: 'stages', message: `duplicate stage id "${d}"` }))
        dupes(roadmap.stages.flatMap((x) => x.topics.map((t) => t.id))).forEach((d) => errors.push({ file, path: 'stages', message: `duplicate topic id "${d}"` }))
        roadmap.stages.forEach((st, i) => {
          ids.add(`stage:${st.id}`)
          st.topics.forEach((t, j) => {
            ids.add(`topic:${t.id}`)
            t.links.forEach((l, k) => {
              const [kind, ref] = Object.entries(l)[0] as [keyof typeof have, string]
              if (!have[kind].has(ref)) errors.push({ file, path: `stages[${i}].topics[${j}].links[${k}]`, message: `${kind} "${ref}" does not exist in ${s.id}` })
            })
          })
        })
      }
    }
  }

  /* modules turned on without content: fine (Coming soon), but say so once */
  if (modules.has('roadmap') && !roadmap) warnings.push({ file: at('roadmap.json'), path: '(file)', message: 'roadmap module is on but there is no roadmap.json (shows Coming soon)' })

  /* retired */
  if (s.retired !== undefined) {
    const file = at('retired.json')
    const raw = parseJson(file, s.retired, errors)
    if (raw !== undefined) {
      const parsed = RetiredSchema.safeParse(raw)
      if (!parsed.success) errors.push(...zodIssues(file, parsed.error))
      else parsed.data.retired.forEach((r, i) => {
        if (ids.has(r.id)) errors.push({ file, path: `retired[${i}].id`, message: `"${r.id}" is retired but still used: retired ids are never reused` })
      })
    }
  }

  const status = (x?: 'draft' | 'ready') => x ?? 'ready'
  const index: SubjectIndex = {
    chapters: chapters
      .map(({ id, no, group, title, subtitle, blurb, lang, accent, sources, minutes, status }) => ({ id, no, group, title, subtitle, blurb, lang, accent, sources, minutes, status }))
      .sort(chapterOrder),
    quiz: sets.map((x) => ({
      id: x.id,
      title: x.title,
      questions: x.questions.length,
      questionIds: x.questions.map((q) => q.id),
      questionHashes: x.questions.map(questionHash),
      tags: [...new Set(x.questions.flatMap((q) => q.tags ?? []))].sort(),
      topic: x.topic,
      toeicPart: x.toeicPart,
      chapter: x.chapter,
      status: status(x.status),
      kind: x.kind,
      media: x.media,
    })),
    decks: decks.map((d) => ({ id: d.id, title: d.title, newPerDay: d.newPerDay, cardIds: d.cards.map((c) => c.id), status: status(d.status) })),
    roadmap,
    links: (links?.links ?? []).map(({ id, title, section, minutes, kind, url, subtitle, note, color, date, dateLabel, image, tags, youtube, quiz, channel, checkedAt }) => ({
      id,
      title,
      section,
      minutes,
      kind,
      url,
      subtitle,
      note,
      color,
      date,
      dateLabel,
      image,
      tags,
      youtube,
      quiz,
      channel,
      checkedAt,
    })),
    linkSections: (links?.sections ?? []).map(({ id, title, short, intro, introTitle, tags, sources }) => ({
      id,
      title,
      short,
      introTitle,
      introHtml: intro ? renderBlock(intro) : undefined,
      tags,
      sources,
    })),
    linkTags: links?.tags ?? [],
  }
  return { errors, warnings, index, ids }
}

/** Lessons first by number (then by id), extras after. */
function chapterOrder(a: ChapterIndex, b: ChapterIndex): number {
  if (a.group !== b.group) return a.group === 'lesson' ? -1 : 1
  const na = typeof a.no === 'number' ? a.no : Number.POSITIVE_INFINITY
  const nb = typeof b.no === 'number' ? b.no : Number.POSITIVE_INFINITY
  return na - nb || String(a.no).localeCompare(String(b.no)) || a.id.localeCompare(b.id)
}

function dupes(xs: string[]): string[] {
  const seen = new Set<string>()
  const out = new Set<string>()
  for (const x of xs) (seen.has(x) ? out : seen).add(x)
  return [...out]
}

/* ---------------- id stability (§4.6.3) ---------------- */

/**
 * Pulls forever-ids out of a subject's files at an older commit, tolerantly (no schema: old files may not
 * match today's schema). Keys are 'path inside the subject folder' → text.
 */
export function idsFromFiles(files: Record<string, string>): Set<string> {
  const ids = new Set<string>()
  const json = (t: string): unknown => {
    try {
      return JSON.parse(t)
    } catch {
      return undefined
    }
  }
  for (const [rel, text] of Object.entries(files)) {
    if (/^chapters\/[^/]+\.mdx$/.test(rel)) {
      try {
        const fm = splitFrontmatter(text)?.data as { id?: unknown } | undefined
        if (typeof fm?.id === 'string') ids.add(`chapter:${fm.id}`)
      } catch {
        /* unparsable old frontmatter: nothing to protect */
      }
    } else if (/^quiz\/[^/]+\.json$/.test(rel)) {
      const d = json(text) as { id?: string; questions?: { id?: string }[] } | undefined
      if (d?.id) {
        ids.add(`quiz:${d.id}`)
        d.questions?.forEach((q) => q.id && ids.add(`question:${d.id}/${q.id}`))
      }
    } else if (/^decks\/[^/]+\.json$/.test(rel)) {
      const d = json(text) as { id?: string; cards?: { id?: string }[] } | undefined
      if (d?.id) {
        ids.add(`deck:${d.id}`)
        d.cards?.forEach((c) => c.id && ids.add(`card:${d.id}/${c.id}`))
      }
    } else if (rel === 'roadmap.json') {
      const d = json(text) as { stages?: { id?: string; topics?: { id?: string }[] }[] } | undefined
      d?.stages?.forEach((st) => {
        if (st.id) ids.add(`stage:${st.id}`)
        st.topics?.forEach((t) => t.id && ids.add(`topic:${t.id}`))
      })
    } else if (rel === 'links.json') {
      const d = json(text) as { links?: { id?: string }[] } | undefined
      d?.links?.forEach((l) => l.id && ids.add(`link:${l.id}`))
    }
  }
  return ids
}

/** Ids that existed before and are gone now without being retired. */
export function lostIds(before: Set<string>, now: Set<string>, retiredText: string | undefined): string[] {
  let retired = new Set<string>()
  if (retiredText) {
    try {
      retired = new Set((JSON.parse(retiredText) as { retired?: { id: string }[] }).retired?.map((r) => r.id) ?? [])
    } catch {
      /* reported by checkSubject */
    }
  }
  return [...before].filter((id) => !now.has(id) && !retired.has(id)).sort()
}
