/**
 * Headless Chrome / Edge over the DevTools protocol with Node's own WebSocket (no extra package).
 * Shared by `npm run shots` (Collection previews) and `npm run shots:links` (link previews).
 */
import { spawn } from 'node:child_process'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const PORT = 9333
export const WIDTH = 1280
export const HEIGHT = 800

const CANDIDATES = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].filter(Boolean) as string[]

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

export class Cdp {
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

export async function evaluate<T>(cdp: Cdp, expression: string): Promise<T> {
  const r = await cdp.send<{ result: { value: T } }>('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
  return r.result.value
}

export async function open(cdp: Cdp, url: string) {
  const loaded = cdp.once('Page.loadEventFired')
  await cdp.send('Page.navigate', { url })
  await loaded
  // lazy route chunks, fonts and KaTeX settle
  await evaluate(cdp, 'document.fonts.ready.then(() => true)')
  await sleep(1200)
}

/** Start a fresh headless browser (temp profile, 1280 × 800, light scheme), run `fn`, then clean up. */
export async function withChrome(fn: (cdp: Cdp) => Promise<void>) {
  const chrome = CANDIDATES.find((p) => existsSync(p))
  if (!chrome) throw new Error('No Chrome or Edge found. Set CHROME_PATH.')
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
    await fn(cdp)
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
