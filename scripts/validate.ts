/**
 * npm run validate – checks that run before every build (and so before every Vercel deploy).
 * docs/DESIGN.md §4.6:
 *   1. storage guard: feature code never touches browser storage directly
 *   2. every subject's config, chapters, quiz sets, decks, roadmap and links against their zod schemas
 *   3. cross-references (sources, roadmap links, passages, images, MDX tags, answer indexes)
 *   4. id stability against the last commit (ids are forever; removed ids go in retired.json)
 *   5. writes src/generated/content-index.json
 *
 * Flags: --no-fail  print errors but exit 0 (used before `npm run dev`, so a half-written file
 *                   doesn't stop the dev server; the build never uses it)
 */
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { pathToFileURL } from 'node:url'
import { SHARED_MDX_NAMES } from '../src/components/content/mdxNames'
import { checkSubject, idsFromFiles, lostIds, type ContentIndex, type Issue, type SubjectFiles } from './content/check'

const ROOT = process.cwd()
const SRC = join(ROOT, 'src')
const SUBJECTS = join(SRC, 'subjects')
const NO_FAIL = process.argv.includes('--no-fail')
const errors: string[] = []
const warnings: string[] = []
const fmt = (i: Issue) => `${i.file} › ${i.path}: ${i.message}`

function walk(dir: string, out: string[] = []): string[] {
  if (!existsSync(dir)) return out
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) {
      if (name === 'generated' || name === 'node_modules') continue
      walk(p, out)
    } else out.push(p)
  }
  return out
}

/* ---------- 1. storage guard ---------- */
/** Blanks out comments (keeping line numbers) so a comment may name the API it warns about. Same rule as ESLint. */
function stripComments(src: string): string {
  return src.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' ')).replace(/(^|[^:'"`])\/\/.*$/gm, '$1')
}
const ADAPTERS = join(SRC, 'lib', 'store', 'adapters') + sep
for (const file of walk(SRC).filter((f) => /\.(ts|tsx|js|jsx|mdx)$/.test(f))) {
  if (file.startsWith(ADAPTERS)) continue
  stripComments(readFileSync(file, 'utf8'))
    .split('\n')
    .forEach((line, i) => {
      if (/\b(localStorage|sessionStorage)\b/.test(line)) errors.push(`${relative(ROOT, file)}:${i + 1} › uses browser storage directly; go through src/lib/store`)
    })
}

/* ---------- 2–3. subjects ---------- */
const read = (p: string) => readFileSync(p, 'utf8')
const readDir = (dir: string, ext: string) =>
  existsSync(dir)
    ? Object.fromEntries(
        readdirSync(dir)
          .filter((f) => f.endsWith(ext))
          .map((f) => [f.slice(0, -ext.length), read(join(dir, f))]),
      )
    : {}
const optional = (p: string) => (existsSync(p) ? read(p) : undefined)

/** Capitalised keys of `export const mdxComponents = { … }` in widgets/index.ts. */
function widgetNames(dir: string): string[] {
  const file = ['index.ts', 'index.tsx'].map((f) => join(dir, 'widgets', f)).find(existsSync)
  if (!file) return []
  const m = /export\s+const\s+mdxComponents\b[^=]*=\s*\{([\s\S]*?)\}/.exec(read(file))
  return m ? [...m[1].matchAll(/\b([A-Z][A-Za-z0-9]*)\b(?=\s*[:,}]|\s*$)/gm)].map((x) => x[1]) : []
}

async function loadConfig(file: string): Promise<unknown> {
  const mod = (await import(pathToFileURL(file).href)) as { default?: Record<string, unknown> }
  if (!mod.default) return undefined
  // functions (lazy widgets) are not data; the schema checks the rest
  return Object.fromEntries(Object.entries(mod.default).filter(([, v]) => typeof v !== 'function'))
}

function git(args: string[]): string | null {
  try {
    return execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 64 * 1024 * 1024 })
  } catch {
    return null
  }
}

const index: ContentIndex = { format: 1, subjects: {} }
const folders = existsSync(SUBJECTS) ? readdirSync(SUBJECTS).filter((f) => statSync(join(SUBJECTS, f)).isDirectory()).sort() : []

// files of every subject at HEAD, for the id-stability check
const headFiles = new Map<string, Record<string, string>>()
const headList = git(['ls-tree', '-r', '--name-only', 'HEAD', '--', 'src/subjects'])
if (headList === null) warnings.push('id stability: no git history here (not a repo or no commits), check skipped')
else
  for (const path of headList.split('\n').filter((p) => /\.(json|mdx)$/.test(p))) {
    const [, , subject, ...rest] = path.split('/')
    const text = git(['show', `HEAD:${path}`])
    if (text === null) continue
    const m = headFiles.get(subject) ?? {}
    m[rest.join('/')] = text
    headFiles.set(subject, m)
  }

for (const id of folders) {
  const dir = join(SUBJECTS, id)
  const cfgFile = join(dir, 'subject.config.ts')
  let config: unknown
  if (existsSync(cfgFile)) {
    try {
      config = await loadConfig(cfgFile)
    } catch (e) {
      errors.push(`${id}/subject.config.ts › (file): could not be loaded: ${(e as Error).message.split('\n')[0]}`)
      continue
    }
  }
  const files: SubjectFiles = {
    id,
    config,
    chapters: readDir(join(dir, 'chapters'), '.mdx'),
    quiz: readDir(join(dir, 'quiz'), '.json'),
    decks: readDir(join(dir, 'decks'), '.json'),
    roadmap: optional(join(dir, 'roadmap.json')),
    links: optional(join(dir, 'links.json')),
    retired: optional(join(dir, 'retired.json')),
    assets: walk(join(dir, 'assets')).map((p) => relative(join(dir, 'assets'), p).split(sep).join('/')),
    widgetNames: widgetNames(dir),
  }
  const r = checkSubject(files, SHARED_MDX_NAMES)
  errors.push(...r.errors.map(fmt))
  warnings.push(...r.warnings.map(fmt))
  if (r.index) index.subjects[id] = r.index

  /* ---------- 4. id stability ---------- */
  const before = headFiles.get(id)
  if (before && r.index) {
    for (const lost of lostIds(idsFromFiles(before), r.ids, files.retired))
      errors.push(`${id} › ${lost}: was in the last commit and is gone. Ids are forever (progress is keyed by them): restore it, or list it in ${id}/retired.json with a reason`)
  }
}
for (const gone of [...headFiles.keys()].filter((s) => !folders.includes(s)))
  warnings.push(`${gone}: the subject folder was in the last commit and is gone; its progress stays in the browser under "${gone}/…"`)

/* ---------- 5. content index ---------- */
const GEN = join(SRC, 'generated')
mkdirSync(GEN, { recursive: true })
writeFileSync(join(GEN, 'content-index.json'), JSON.stringify(index, null, 2) + '\n')

/* ---------- report ---------- */
const subjects = Object.keys(index.subjects)
const counts = subjects
  .map((s) => {
    const x = index.subjects[s]
    return `${s}: ${x.chapters.length} chapters, ${x.quiz.length} sets, ${x.decks.length} decks${x.roadmap ? ', roadmap' : ''}${x.links.length ? `, ${x.links.length} links` : ''}`
  })
  .join(' · ')
for (const w of warnings) console.warn('  ! ' + w)
if (errors.length) {
  console.error(`validate: ${errors.length} error(s)\n`)
  for (const e of errors) console.error('  ✗ ' + e)
  if (!NO_FAIL) process.exit(1)
  console.error('\n(--no-fail: continuing anyway; `npm run build` will stop on these)')
} else console.log(`validate: ok · ${subjects.length} subject(s) · ${counts || 'no content yet'}`)
