/**
 * `npm run shots [-- <base-url>]`: takes the page-template previews shown on /collection.
 *
 * Needs the app running (`npm run dev`, default http://localhost:5173, or `npm run preview` + its URL) and
 * Chrome or Edge installed (set CHROME_PATH to use another one). Opens /collection in a fresh headless
 * profile (no progress), reads the template cards (`data-shot` + `data-example`), opens each example at
 * 1280 × 800 and saves `public/collection/<shot>.webp`; then turns on dark mode with the sidebar's own button
 * and saves `<shot>-dark.webp`. Talks to the browser over the DevTools protocol with Node's own WebSocket,
 * so it needs no extra package.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { evaluate, open, sleep, withChrome } from './chrome'

const BASE = (process.argv[2] ?? 'http://localhost:5173').replace(/\/$/, '')
const OUT = resolve(import.meta.dirname, '../public/collection')

async function main() {
  try {
    await fetch(BASE)
  } catch {
    throw new Error(`${BASE} is not answering. Start the app first (npm run dev).`)
  }
  await withChrome(async (cdp) => {
    await open(cdp, `${BASE}/collection`)
    const shots = await evaluate<{ shot: string; url: string }[]>(
      cdp,
      `[...document.querySelectorAll('[data-shot][data-example]')].map((el) => ({ shot: el.dataset.shot, url: el.dataset.example }))`,
    )
    if (!shots.length) throw new Error('No template cards found on /collection.')

    mkdirSync(OUT, { recursive: true })
    for (const theme of ['light', 'dark'] as const) {
      if (theme === 'dark') {
        // the app keeps the theme in its store: switch it the way a user does, then every page boots dark
        await open(cdp, `${BASE}/collection`)
        const ok = await evaluate<boolean>(cdp, `(() => { const b = document.querySelector('[aria-label="Switch to dark mode"]'); b?.click(); return !!b })()`)
        if (!ok) throw new Error('No "Switch to dark mode" button found in the sidebar.')
        await sleep(300)
      }
      for (const { shot, url } of shots) {
        await open(cdp, BASE + url)
        const scheme = await evaluate<string>(cdp, 'document.documentElement.dataset.theme')
        if (scheme !== theme) throw new Error(`${url} opened in ${scheme} mode, expected ${theme}.`)
        const { data } = await cdp.send<{ data: string }>('Page.captureScreenshot', { format: 'webp', quality: 80 })
        const file = theme === 'dark' ? `${shot}-dark.webp` : `${shot}.webp`
        writeFileSync(join(OUT, file), Buffer.from(data, 'base64'))
        console.log(`  ${file}  ←  ${url}`)
      }
    }
    console.log(`${shots.length * 2} previews (light + dark) written to public/collection/`)
  })
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e)
  process.exit(1)
})
