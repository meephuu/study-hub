/**
 * npm run validate – checks that run before every build (and so before every Vercel deploy).
 *
 * M0: the storage guard (feature code never touches browser storage directly).
 * M2 adds: content schemas, cross-references, the id-stability check and the content index.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, sep } from 'node:path'

const ROOT = process.cwd()
const SRC = join(ROOT, 'src')
const errors: string[] = []

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) {
      if (name === 'generated') continue
      walk(p, out)
    } else if (/\.(ts|tsx|js|jsx|mdx)$/.test(name)) out.push(p)
  }
  return out
}

/* ---------- storage guard ---------- */
/** Blanks out comments (keeping line numbers) so a comment may name the API it warns about. Same rule as ESLint. */
function stripComments(src: string): string {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' '))
    .replace(/(^|[^:'"`])\/\/.*$/gm, '$1')
}

const ADAPTERS = join(SRC, 'lib', 'store', 'adapters') + sep
for (const file of walk(SRC)) {
  if (file.startsWith(ADAPTERS)) continue
  const lines = stripComments(readFileSync(file, 'utf8')).split('\n')
  lines.forEach((line, i) => {
    if (/\b(localStorage|sessionStorage)\b/.test(line)) {
      errors.push(`${relative(ROOT, file)}:${i + 1} › uses browser storage directly; go through src/lib/store`)
    }
  })
}

/* ---------- report ---------- */
if (errors.length) {
  console.error(`validate: ${errors.length} error(s)\n`)
  for (const e of errors) console.error('  ✗ ' + e)
  process.exit(1)
}
console.log('validate: ok (storage guard)')
