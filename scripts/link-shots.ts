/**
 * `npm run shots:links [-- <subject>]`: takes the preview pictures of external links that declare an `image`
 * in a subject's links.json (the Y3T1 Final summary sites). Opens each `url` at 1280 × 800 in a fresh headless
 * Chrome / Edge and saves the picture at `public<image>`. Re-run when a linked site changes.
 */
import { mkdirSync, readFileSync, readdirSync, existsSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { open, sleep, withChrome } from './chrome'

const ROOT = resolve(import.meta.dirname, '..')
const only = process.argv[2]

type Link = { id: string; url: string; image?: string }

async function main() {
  const subjects = readdirSync(join(ROOT, 'src/subjects')).filter((s) => !only || s === only)
  const jobs: { subject: string; link: Link }[] = []
  for (const s of subjects) {
    const file = join(ROOT, 'src/subjects', s, 'links.json')
    if (!existsSync(file)) continue
    const { links } = JSON.parse(readFileSync(file, 'utf8')) as { links: Link[] }
    links.filter((l) => l.image).forEach((link) => jobs.push({ subject: s, link }))
  }
  if (!jobs.length) throw new Error(only ? `No links with an image in ${only}.` : 'No links with an image.')

  await withChrome(async (cdp) => {
    for (const { subject, link } of jobs) {
      await open(cdp, link.url)
      await sleep(800)
      const { data } = await cdp.send<{ data: string }>('Page.captureScreenshot', { format: 'webp', quality: 80 })
      const out = join(ROOT, 'public', link.image!)
      mkdirSync(dirname(out), { recursive: true })
      writeFileSync(out, Buffer.from(data, 'base64'))
      console.log(`  ${subject}/${link.id}  →  public${link.image}`)
    }
  })
  console.log(`${jobs.length} link previews written`)
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e)
  process.exit(1)
})
