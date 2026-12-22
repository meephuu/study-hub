import { describe, expect, it } from 'vitest'
import { createLimiter, createMemoryStorage, handleProgress, passcodeMatches, type ProgressStorage } from '../../../api/_lib/progressHandler'
import { createSupabaseStorage } from '../../../api/_lib/supabaseStorage'
import { createMemoryAdapter } from '../store/adapters/memory'
import { createStore } from '../store/store'
import type { ProgressFile } from '../store/types'
import { createCloudSave } from './cloudSave'
import { looksLikeProgressFile, mergeProgressFiles } from './mergeFiles'

const CODE = 'correct horse battery staple'

/** a fake /api/progress backed by the real handler */
function server(opts: { passcode?: string; storage?: ProgressStorage | null; perAddress?: number } = {}) {
  const storage = opts.storage === undefined ? createMemoryStorage() : opts.storage
  const lock = createMemoryStorage()
  const limiter = createLimiter(opts.perAddress ?? 3)
  let online = true
  let ip = '1.2.3.4'
  let clock = Date.parse('2026-12-22T10:00:00Z')
  const fetchFn = (async (_url: string, init?: RequestInit) => {
    if (!online) throw new TypeError('Failed to fetch')
    const h = new Headers(init?.headers)
    const out = await handleProgress(
      { method: init?.method ?? 'GET', passcode: h.get('x-sync-passcode'), ip, body: (init?.body as string) ?? null, secure: true },
      { passcode: 'passcode' in opts ? opts.passcode : CODE, storage, lock, limiter, now: () => clock },
    )
    return new Response(JSON.stringify(out.body), { status: out.status })
  }) as typeof fetch
  return {
    fetchFn,
    storage,
    setOnline: (v: boolean) => (online = v),
    setIp: (v: string) => (ip = v),
    advance: (ms: number) => (clock += ms),
  }
}

function device(fetchFn: typeof fetch) {
  const store = createStore(createMemoryAdapter())
  const cloud = createCloudSave({ store, fetch: fetchFn, validate: (x) => (looksLikeProgressFile(x) ? x : null), debounceMs: 10 })
  return { store, cloud }
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

describe('passcode', () => {
  it('compares in constant time and only matches the exact passcode', () => {
    expect(passcodeMatches(CODE, CODE)).toBe(true)
    expect(passcodeMatches(CODE + ' ', CODE)).toBe(false)
    expect(passcodeMatches('', CODE)).toBe(false)
  })

  it('wrong passcode → error, and after too many misses the address is blocked', async () => {
    const s = server()
    const { cloud } = device(s.fetchFn)
    await cloud.connect('nope')
    expect(cloud.status().error?.kind).toBe('wrong-passcode')
    await cloud.saveNow()
    await cloud.saveNow()
    await cloud.saveNow()
    expect(cloud.status().error?.kind).toBe('rate-limited')
  })

  it('shared lockout: 10 wrong guesses from any addresses lock everyone (even the right passcode) for an hour', async () => {
    const s = server({ perAddress: 100 })
    const attacker = device(s.fetchFn)
    await attacker.cloud.connect('000000')
    for (let i = 1; i < 9; i++) {
      s.setIp(`10.0.0.${i}`)
      await attacker.cloud.saveNow()
      expect(attacker.cloud.status().error?.kind).toBe('wrong-passcode')
    }
    s.setIp('10.0.0.99')
    await attacker.cloud.saveNow() // 10th miss
    expect(attacker.cloud.status().error?.kind).toBe('rate-limited')
    expect(attacker.cloud.status().error?.message).toMatch(/locked for 60 min/)

    s.setIp('5.5.5.5')
    const phu = device(s.fetchFn)
    await phu.cloud.connect(CODE)
    expect(phu.cloud.status().error?.kind).toBe('rate-limited')
    s.advance(61 * 60_000)
    await phu.cloud.saveNow()
    expect(phu.cloud.status().state).toBe('idle')
  })

  it('misses older than the window do not add up', async () => {
    const s = server({ perAddress: 100 })
    const d = device(s.fetchFn)
    await d.cloud.connect('111111')
    for (let i = 0; i < 8; i++) await d.cloud.saveNow() // 9 misses
    s.advance(61 * 60_000)
    await d.cloud.saveNow() // window restarted: 1 miss
    expect(d.cloud.status().error?.kind).toBe('wrong-passcode')
  })

  it('not configured / offline are reported as such', async () => {
    const a = device(server({ passcode: undefined }).fetchFn)
    await a.cloud.connect(CODE)
    expect(a.cloud.status().error?.kind).toBe('not-configured')
    const s = server()
    const b = device(s.fetchFn)
    s.setOnline(false)
    await b.cloud.connect(CODE)
    expect(b.cloud.status().error?.kind).toBe('offline')
    s.setOnline(true)
    await b.cloud.saveNow()
    expect(b.cloud.status().state).toBe('idle')
  })
})

describe('two devices', () => {
  it('laptop and phone merge instead of overwriting each other', async () => {
    const s = server()
    const laptop = device(s.fetchFn)
    const phone = device(s.fetchFn)
    laptop.store.set('toeic/quiz', 'a:set1/q1', 'laptop answer')
    laptop.store.append('toeic/flashcards', 'log', { card: 'c1', rating: 3 })
    phone.store.set('toeic/quiz', 'a:set1/q2', 'phone answer')
    phone.store.append('toeic/flashcards', 'log', { card: 'c2', rating: 1 })

    await laptop.cloud.connect(CODE)
    await phone.cloud.connect(CODE) // phone saves: server merges, phone gets the laptop's progress back
    await laptop.cloud.loadNow()

    for (const d of [laptop, phone]) {
      expect(d.store.get('toeic/quiz', 'a:set1/q1')).toBe('laptop answer')
      expect(d.store.get('toeic/quiz', 'a:set1/q2')).toBe('phone answer')
      expect(d.store.readLog('toeic/flashcards', 'log')).toHaveLength(2)
    }
    const saved = JSON.parse((s.storage as ReturnType<typeof createMemoryStorage>).peek()!) as ProgressFile
    expect(saved.namespaces['toeic/flashcards'].logs.log).toHaveLength(2)
  })

  it('the newer edit of the same record wins on both devices', async () => {
    const s = server()
    const laptop = device(s.fetchFn)
    const phone = device(s.fetchFn)
    laptop.store.set('app/ui', 'theme', 'light')
    await wait(5)
    phone.store.set('app/ui', 'theme', 'dark')
    await phone.cloud.connect(CODE)
    await laptop.cloud.connect(CODE)
    expect(laptop.store.get('app/ui', 'theme')).toBe('dark')
    expect(phone.store.get('app/ui', 'theme')).toBe('dark')
  })

  it('never uploads the passcode', async () => {
    const s = server()
    const laptop = device(s.fetchFn)
    await laptop.cloud.connect(CODE)
    expect((s.storage as ReturnType<typeof createMemoryStorage>).peek()).not.toContain(CODE)
  })

  it('saves automatically after a change, without looping on its own import', async () => {
    const s = server()
    let puts = 0
    const counting = (async (u: string, init?: RequestInit) => {
      if (init?.method === 'PUT') puts++
      return s.fetchFn(u, init)
    }) as typeof fetch
    const laptop = device(counting)
    await laptop.cloud.connect(CODE)
    expect(puts).toBe(1)
    laptop.store.set('toeic/quiz', 'a:set1/q1', 'x')
    expect(laptop.cloud.status().pending).toBe(true)
    await wait(40)
    expect(puts).toBe(2)
    await wait(40)
    expect(puts).toBe(2)
    expect(laptop.cloud.status().pending).toBe(false)
  })

  it('retries the write when another device saved in between (compare-and-swap)', async () => {
    const inner = createMemoryStorage()
    let raced = false
    const racy: ProgressStorage = {
      read: () => inner.read(),
      async write(text, etag) {
        if (!raced) {
          raced = true
          // the phone writes first
          const other: ProgressFile = { app: 'study-hub', format: 1, exportedAt: '2026-01-01T00:00:00.000Z', deviceId: 'phone', namespaces: { 'toeic/quiz': { schema: 1, records: { q9: { v: 'phone', u: '2026-01-01T00:00:00.000Z' } }, logs: {} } } }
          await inner.write(JSON.stringify(other), etag)
        }
        return inner.write(text, etag)
      },
    }
    const s = server({ storage: racy })
    const laptop = device(s.fetchFn)
    laptop.store.set('toeic/quiz', 'q1', 'laptop')
    await laptop.cloud.connect(CODE)
    expect(laptop.store.get('toeic/quiz', 'q9')).toBe('phone')
    expect(JSON.parse(inner.peek()!).namespaces['toeic/quiz'].records.q1.v).toBe('laptop')
  })
})

describe('number of saves', () => {
  /** counts PUTs in front of a server */
  const counted = (f: typeof fetch) => {
    const n = { puts: 0 }
    const fetchFn = (async (u: string, init?: RequestInit) => {
      if (init?.method === 'PUT') n.puts++
      return f(u, init)
    }) as typeof fetch
    return { n, fetchFn }
  }

  it('stops retrying when every write is refused (this once used up a month of Blob writes)', async () => {
    const inner = createMemoryStorage()
    let refuse = false
    const s = server({ storage: { read: () => inner.read(), write: async (t, e) => !refuse && inner.write(t, e) } })
    const { n, fetchFn } = counted(s.fetchFn)
    const d = device(fetchFn)
    await d.cloud.connect(CODE)
    refuse = true
    n.puts = 0
    d.store.set('toeic/quiz', 'q1', 'x')
    await wait(700) // 10 ms, then retries after 20, 40, 80, 160
    expect(n.puts).toBe(5)
    expect(d.cloud.status()).toMatchObject({ state: 'error', pending: true })
    // the next change tries again, and works once the server does
    refuse = false
    d.store.set('toeic/quiz', 'q2', 'y')
    await wait(60)
    expect(n.puts).toBe(6)
    expect(d.cloud.status()).toMatchObject({ state: 'idle', pending: false })
  })

  it('quiet changes wait for the next save or for the page to be hidden', async () => {
    const s = server()
    const { n, fetchFn } = counted(s.fetchFn)
    const store = createStore(createMemoryAdapter())
    const cloud = createCloudSave({ store, fetch: fetchFn, validate: (x) => (looksLikeProgressFile(x) ? x : null), debounceMs: 10, quiet: (_ns, key) => key.startsWith('pos:') })
    await cloud.connect(CODE)
    n.puts = 0
    for (let y = 0; y < 5; y++) store.set('toeic/summary', 'pos:g1', { y })
    await wait(50)
    expect(n.puts).toBe(0)
    await cloud.flushPending()
    expect(n.puts).toBe(1)
    await cloud.flushPending() // nothing new
    expect(n.puts).toBe(1)
    const saved = JSON.parse((s.storage as ReturnType<typeof createMemoryStorage>).peek()!) as ProgressFile
    expect(saved.namespaces['toeic/summary'].records['pos:g1'].v).toEqual({ y: 4 })
  })

  it('a change made in another tab is left to that tab', async () => {
    let external: (ns: string) => void = () => {}
    const store = createStore({ ...createMemoryAdapter(), onExternalChange: (cb) => ((external = cb), () => {}) })
    const { n, fetchFn } = counted(server().fetchFn)
    const cloud = createCloudSave({ store, fetch: fetchFn, validate: (x) => (looksLikeProgressFile(x) ? x : null), debounceMs: 10 })
    await cloud.connect(CODE)
    external('toeic/quiz')
    await wait(40)
    expect(n.puts).toBe(1)
  })
})

describe('Supabase storage', () => {
  /** the few REST calls the storage makes, answered like Supabase does */
  function fakeSupabase() {
    const rows = new Map<string, { body: string; version: number }>()
    const calls: Array<{ method: string; headers: Headers }> = []
    const fetchFn = (async (u: string, init: RequestInit = {}) => {
      const url = new URL(u)
      const method = init.method ?? 'GET'
      calls.push({ method, headers: new Headers(init.headers) })
      expect(url.origin + url.pathname).toBe('https://x.supabase.co/rest/v1/cloud_save')
      const path = url.searchParams.get('path')?.replace(/^eq\./, '') ?? ''
      const cur = rows.get(path)
      if (method === 'GET') return Response.json(cur ? [cur] : [])
      const data = JSON.parse(init.body as string) as { path: string; body: string; version: number }
      if (method === 'POST') {
        if (rows.has(data.path)) return Response.json({ code: '23505' }, { status: 409 })
        rows.set(data.path, { body: data.body, version: 1 })
        return new Response(null, { status: 201 })
      }
      if (!cur || url.searchParams.get('version') !== `eq.${cur.version}`) return Response.json([])
      rows.set(path, { body: data.body, version: data.version })
      return Response.json([{ version: data.version }])
    }) as typeof fetch
    return { fetchFn, calls }
  }
  const at = (f: typeof fetch, path = 'study-hub/progress.json') => createSupabaseStorage({ url: 'https://x.supabase.co/', secretKey: 'sb_secret_test', path, fetch: f })

  it('creates, reads and updates; refuses a write based on an old version', async () => {
    const db = fakeSupabase()
    const st = at(db.fetchFn)
    expect(await st.read()).toBeNull()
    expect(await st.write('one', null)).toBe(true)
    expect(await st.write('again', null)).toBe(false)
    const first = await st.read()
    expect(first).toEqual({ text: 'one', etag: '1' })
    expect(await st.write('two', first!.etag)).toBe(true)
    expect(await st.write('stale', first!.etag)).toBe(false)
    expect((await st.read())!.text).toBe('two')
    expect(await at(db.fetchFn, 'study-hub/lock.json').read()).toBeNull()
    expect(db.calls.every((c) => c.headers.get('apikey') === 'sb_secret_test' && !c.headers.has('authorization'))).toBe(true)
  })

  it('two devices sync through it', async () => {
    const s = server({ storage: at(fakeSupabase().fetchFn) })
    const laptop = device(s.fetchFn)
    const phone = device(s.fetchFn)
    laptop.store.set('toeic/quiz', 'q1', 'laptop')
    phone.store.set('toeic/quiz', 'q2', 'phone')
    await Promise.all([laptop.cloud.connect(CODE), phone.cloud.connect(CODE)])
    await laptop.cloud.loadNow()
    expect(laptop.store.get('toeic/quiz', 'q2')).toBe('phone')
    await phone.cloud.loadNow()
    expect(phone.store.get('toeic/quiz', 'q1')).toBe('laptop')
  })

  it('throws on a server error instead of treating it as empty', async () => {
    const st = at((async () => new Response('project paused', { status: 540 })) as typeof fetch)
    await expect(st.read()).rejects.toThrow(/540 project paused/)
    await expect(st.write('x', '1')).rejects.toThrow(/540/)
  })
})

describe('mergeProgressFiles', () => {
  const file = (ns: ProgressFile['namespaces']): ProgressFile => ({ app: 'study-hub', format: 1, exportedAt: '2026-12-21T00:00:00.000Z', deviceId: 'd', namespaces: ns })
  it('keeps the newer schema’s records but always unions logs', () => {
    const a = file({ 'toeic/x': { schema: 2, records: { k: { v: 'new', u: '2026-01-01' } }, logs: { l: [{ id: '1', at: '1', device: 'a', entry: 1 }] } } })
    const b = file({ 'toeic/x': { schema: 1, records: { k: { v: 'old', u: '2027-01-01' } }, logs: { l: [{ id: '2', at: '2', device: 'b', entry: 2 }] } } })
    const m = mergeProgressFiles(a, b)
    expect(m.namespaces['toeic/x'].schema).toBe(2)
    expect(m.namespaces['toeic/x'].records.k.v).toBe('new')
    expect(m.namespaces['toeic/x'].logs.l.map((e) => e.id)).toEqual(['1', '2'])
  })
  it('rejects things that are not progress files', () => {
    expect(looksLikeProgressFile({ app: 'other' })).toBe(false)
    expect(looksLikeProgressFile(file({ bad: { schema: 1, records: {}, logs: {} } }))).toBe(false)
    expect(looksLikeProgressFile(file({}))).toBe(true)
  })
})
