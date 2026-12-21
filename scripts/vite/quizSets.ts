/**
 * Vite plugin: `import sets from 'virtual:quiz-sets'` gives `{ '<subject>/<set>': () => Promise<RenderedSet> }`,
 * one lazy chunk per set, rendered from `src/subjects/<subject>/quiz/<set>.json` at build time (quizRender.ts).
 * The JSON is checked by `npm run validate`; here a broken file only stops that one set from loading.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, resolve, sep } from 'node:path'
import type { Plugin, ViteDevServer } from 'vite'
import { renderSet } from '../content/quizRender'
import type { QuizSet } from '../../src/lib/content/schemas'

const INDEX = 'virtual:quiz-sets'
const R_INDEX = '\0' + INDEX
const SET = 'virtual:quiz-set/'
const R_SET = '\0quiz-set:'

export function quizSets(): Plugin {
  let subjectsDir = ''
  const list = () => {
    const out: { key: string; file: string }[] = []
    if (!existsSync(subjectsDir)) return out
    for (const subject of readdirSync(subjectsDir)) {
      const dir = join(subjectsDir, subject, 'quiz')
      if (!existsSync(dir)) continue
      for (const f of readdirSync(dir)) if (f.endsWith('.json')) out.push({ key: `${subject}/${f.slice(0, -5)}`, file: join(dir, f) })
    }
    return out.sort((a, b) => a.key.localeCompare(b.key))
  }
  const isQuizFile = (p: string) => {
    const rel = resolve(p).slice(subjectsDir.length + 1).split(sep)
    return resolve(p).startsWith(subjectsDir + sep) && rel.length === 3 && rel[1] === 'quiz' && rel[2].endsWith('.json')
  }
  const reload = (server: ViteDevServer, file?: string) => {
    const ids = [R_INDEX]
    if (file) {
      const rel = resolve(file).slice(subjectsDir.length + 1).split(sep)
      ids.push(`${R_SET}${rel[0]}/${rel[2].slice(0, -5)}`)
    }
    for (const id of ids) {
      const mod = server.moduleGraph.getModuleById(id)
      if (mod) server.moduleGraph.invalidateModule(mod)
    }
    server.ws.send({ type: 'full-reload' })
  }

  return {
    name: 'study-hub-quiz-sets',
    configResolved(cfg) {
      subjectsDir = resolve(cfg.root, 'src/subjects')
    },
    resolveId(id) {
      if (id === INDEX) return R_INDEX
      if (id.startsWith(SET)) return R_SET + id.slice(SET.length)
    },
    load(id) {
      if (id === R_INDEX) {
        const rows = list().map(({ key }) => `  ${JSON.stringify(key)}: () => import(${JSON.stringify(SET + key)}).then((m) => m.default),`)
        return `export default {\n${rows.join('\n')}\n}\n`
      }
      if (id.startsWith(R_SET)) {
        const [subject, set] = id.slice(R_SET.length).split('/')
        const file = join(subjectsDir, subject, 'quiz', `${set}.json`)
        this.addWatchFile(file)
        let raw: QuizSet
        try {
          raw = JSON.parse(readFileSync(file, 'utf8')) as QuizSet
        } catch (e) {
          this.error(`${subject}/quiz/${set}.json is not valid JSON: ${(e as Error).message}`)
        }
        return `export default ${JSON.stringify(renderSet(raw))}\n`
      }
    },
    configureServer(server) {
      server.watcher.on('add', (p) => isQuizFile(p) && reload(server))
      server.watcher.on('unlink', (p) => isQuizFile(p) && reload(server))
      server.watcher.on('change', (p) => isQuizFile(p) && reload(server, p))
    },
  }
}
