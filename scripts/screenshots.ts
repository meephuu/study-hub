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
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

const BASE = (process.argv[2] ?? 'http://localhost:5173').replace(/\/$/, '')
const OUT = resolve(import.meta.dirname, '../public/collection')
const PORT = 9333
const WIDTH = 1280
const HEIGHT = 800

const CANDIDATES = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].filter(Boolean) as string[]

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

class Cdp {
  private id = 0
  private pending = new Map<number, (msg: { result?: unknown; error?: { message: string } }) => void>()
  private listeners: ((msg: { method?: string }) => void)[] = []
  private constructor(private ws: WebSocket) {
    ws.addEventListener('message', (e) => {
      const msg = JSON.parse(String(e.data))
      if (msg.id && this.pending.has(msg.id)) {
        this.pending.get(msg.id)!(msg)
        this.pending.delete(msg.id)
      } else this.listeners.forEach((l) => l(msg))
    })
  }
  static open(url: string) {
    return new Promise<Cdp>((ok, fail) => {
      const ws = new WebSocket(url)
      ws.addEventListener('open', () => ok(new Cdp(ws)))
      ws.addEventListener('error', () => fail(new Error(`cannot connect to ${url}`)))
    })
  }
  send<T = unknown>(method: string, params: object = {}) {
    const id = ++this.id
    this.ws.send(JSON.stringify({ id, method, params }))
    return new Promise<T>((ok, fail) => this.pending.set(id, (m) => (m.error ? fail(new Error(`${method}: ${m.error.message}`)) : ok(m.result as T))))
  }
  once(method: string, timeout = 15000) {
    return new Promise<void>((ok) => {
      const done = () => {
        this.listeners = this.listeners.filter((l) => l !== on)
        ok()
      }
      const on = (m: { method?: string }) => m.method === method && done()
      this.listeners.push(on)
      setTimeout(done, timeout)
    })
  }
  close() {
    this.ws.close()
  }
}

async function evaluate<T>(cdp: Cdp, expression: string): Promise<T> {
  const r = await cdp.send<{ result: { value: T } }>('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
  return r.result.value
}

async function open(cdp: Cdp, url: string) {
  const loaded = cdp.once('Page.loadEventFired')
  await cdp.send('Page.navigate', { url })
  await loaded
  // lazy route chunks, fonts and KaTeX settle
  await evaluate(cdp, 'document.fonts.ready.then(() => true)')
  await sleep(1200)
}

async function main() {
  const chrome = CANDIDATES.find((p) => existsSync(p))
  if (!chrome) throw new Error('No Chrome or Edge found. Set CHROME_PATH.')
  try {
    await fetch(BASE)
  } catch {
    throw new Error(`${BASE} is not answering. Start the app first (npm run dev).`)
  }

  const profile = mkdtempSync(join(tmpdir(), 'study-hub-shots-'))
  const proc = spawn(chrome, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--hide-scrollbars', '--no-first-run', '--no-default-browser-check', `--window-size=${WIDTH},${HEIGHT}`, 'about:blank'], { stdio: 'ignore' })
  try {
    let target: { webSocketDebuggerUrl: string } | undefined
    for (let i = 0; i < 50 && !target; i++) {
      await sleep(200)
      try {
        const list = (await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()) as { type: string; webSocketDebuggerUrl: string }[]
        target = list.find((t) => t.type === 'page')
      } catch {
        /* not up yet */
      }
    }
    if (!target) throw new Error('Chrome did not start.')
    const cdp = await Cdp.open(target.webSocketDebuggerUrl)
    await cdp.send('Page.enable')
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: WIDTH, height: HEIGHT, deviceScaleFactor: 1, mobile: false })
    await cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] })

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
    cdp.close()
  } finally {
    proc.kill()
    await sleep(500)
    try {
      rmSync(profile, { recursive: true, force: true })
    } catch {
      /* Chrome may still hold a file for a moment */
    }
  }
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e)
  process.exit(1)
})
