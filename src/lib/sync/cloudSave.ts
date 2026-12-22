/**
 * Client side of cloud save (DESIGN §6.3). Talks to /api/progress and merges through the store, never
 * touching browser storage itself. Dependencies are passed in so tests can run two "devices" against the
 * real request handler.
 *
 *   save: PUT this device's export → the server merges it into the saved file → import the merged file here
 *   load: GET the saved file → import it here (merge)
 *
 * Both directions merge (newer record wins, histories join), so nothing is ever overwritten wholesale.
 * The passcode and last-sync time live in `app/device`, which is never exported, imported or uploaded.
 */
import type { ImportReport, ProgressFile, ProgressStore } from '../store/types'

export const DEVICE_NS = 'app/device' as const
const PASSCODE_KEY = 'syncPasscode'
const LAST_KEY = 'syncLastAt'
const AUTO_KEY = 'syncAuto'
/** automatic tries after "another device was saving", each waiting twice as long; then wait for the next change */
const BUSY_RETRIES = 4

export type CloudErrorKind = 'wrong-passcode' | 'rate-limited' | 'offline' | 'not-configured' | 'too-large' | 'busy' | 'server'

export interface CloudStatus {
  /** off = no passcode on this device */
  state: 'off' | 'idle' | 'syncing' | 'error'
  error?: { kind: CloudErrorKind; message: string }
  lastSyncedAt?: string
  /** a change is waiting for the next automatic save */
  pending: boolean
  lastReport?: ImportReport
}

export interface CloudSaveDeps {
  store: ProgressStore
  fetch: typeof fetch
  /** full schema check of a file from the server; null = not valid */
  validate: (x: unknown) => ProgressFile | null
  endpoint?: string
  /** wait after the last change before an automatic save */
  debounceMs?: number
  /** namespaces whose records must keep this device's value after a cloud import (e.g. last backup date) */
  keepLocal?: Array<[ns: `${string}/${string}`, key: string]>
  /** changes that never start a save by themselves (e.g. scroll position): they go up with the next save, or
   *  when the page is hidden */
  quiet?: (ns: string, key: string) => boolean
  now?: () => Date
}

export class CloudError extends Error {
  constructor(
    public kind: CloudErrorKind,
    message: string,
  ) {
    super(message)
  }
}

const MESSAGES: Record<CloudErrorKind, string> = {
  'wrong-passcode': 'Wrong passcode. Check it and enter it again.',
  'rate-limited': 'Too many wrong passcodes. Cloud save is locked for up to an hour; try again later.',
  offline: "Can't reach the server. Check your internet connection; it will try again when you're back online.",
  'not-configured': 'Cloud save is not set up on the server yet (a SUPABASE setting or SYNC_PASSCODE is missing).',
  'too-large': 'Your progress is too big for cloud save (over 4 MB). Export a file instead.',
  busy: 'Another device was saving at the same time. Your progress is safe here; press Save now to try again.',
  server: 'The server had a problem (the Supabase project may be paused). Your progress is safe here; try again later.',
}

export function createCloudSave(deps: CloudSaveDeps) {
  const { store } = deps
  const endpoint = deps.endpoint ?? '/api/progress'
  const debounceMs = deps.debounceMs ?? 5000
  const now = deps.now ?? (() => new Date())

  let status: CloudStatus = {
    state: store.get<string>(DEVICE_NS, PASSCODE_KEY) ? 'idle' : 'off',
    lastSyncedAt: store.get<string>(DEVICE_NS, LAST_KEY),
    pending: false,
  }
  const listeners = new Set<() => void>()
  const setStatus = (s: Partial<CloudStatus>) => {
    status = { ...status, ...s }
    listeners.forEach((l) => l())
  }

  let running: Promise<void> | null = null
  let again = false
  let importing = false
  let quietWaiting = false
  let busyTries = 0
  let timer: ReturnType<typeof setTimeout> | null = null

  const passcode = () => store.get<string>(DEVICE_NS, PASSCODE_KEY)

  async function call(method: 'GET' | 'PUT', body?: string): Promise<ProgressFile | null> {
    const code = passcode()
    if (!code) throw new CloudError('wrong-passcode', 'Enter the passcode first.')
    let res: Response
    try {
      res = await deps.fetch(endpoint, {
        method,
        headers: { 'x-sync-passcode': code, ...(body ? { 'content-type': 'application/json' } : {}) },
        body,
        cache: 'no-store',
      })
    } catch {
      throw new CloudError('offline', MESSAGES.offline)
    }
    type Body = { file?: unknown; error?: string; message?: string } | null
    let json: Body
    try {
      json = (await res.json()) as Body
    } catch {
      // not JSON: the request reached the app's index.html, so there is no function behind /api/progress
      throw new CloudError('not-configured', MESSAGES['not-configured'])
    }
    if (!res.ok) {
      const kind: CloudErrorKind =
        res.status === 401
          ? 'wrong-passcode'
          : res.status === 429
            ? 'rate-limited'
            : res.status === 503 || res.status === 404
              ? 'not-configured'
              : res.status === 413
                ? 'too-large'
                : res.status === 409
                  ? 'busy'
                  : 'server'
      // the lock message says how many minutes are left
      throw new CloudError(kind, kind === 'rate-limited' && json?.message ? json.message : MESSAGES[kind])
    }
    if (json?.file == null) return null
    const file = deps.validate(json.file)
    if (!file) throw new CloudError('server', 'The saved file on the server is not a valid progress file.')
    return file
  }

  function importHere(file: ProgressFile): ImportReport {
    const kept = (deps.keepLocal ?? []).map(([ns, key]) => [ns, key, store.get(ns, key)] as const)
    importing = true
    try {
      const report = store.import(file, 'merge')
      for (const [ns, key, v] of kept) if (v !== undefined && store.get(ns, key) !== v) store.set(ns, key, v)
      return report
    } finally {
      importing = false
    }
  }

  async function run(kind: 'save' | 'load'): Promise<void> {
    if (!passcode()) return
    if (timer) clearTimeout(timer)
    timer = null
    if (kind === 'save') quietWaiting = false
    setStatus({ state: 'syncing', pending: false })
    try {
      const file = kind === 'save' ? await call('PUT', JSON.stringify(store.export())) : await call('GET')
      const report = file ? importHere(file) : undefined
      const at = now().toISOString()
      importing = true
      store.set(DEVICE_NS, LAST_KEY, at)
      importing = false
      busyTries = 0
      setStatus({ state: 'idle', error: undefined, lastSyncedAt: at, lastReport: report })
    } catch (e) {
      const err = e instanceof CloudError ? e : new CloudError('server', MESSAGES.server)
      setStatus({ state: 'error', error: { kind: err.kind, message: err.message }, pending: kind === 'save' || status.pending })
      // never retry without end: a write that can't succeed would otherwise run up thousands of requests
      if (err.kind === 'busy' && busyTries < BUSY_RETRIES) schedule(debounceMs * 2 ** ++busyTries)
    }
  }

  /** run now, or once more right after the one in progress */
  function sync(kind: 'save' | 'load' = 'save'): Promise<void> {
    if (running) {
      again = true
      return running
    }
    running = run(kind).finally(() => {
      running = null
      if (again) {
        again = false
        void sync('save')
      }
    })
    return running
  }

  /** a wrong passcode needs Phu: automatic saves stop until it is entered again. During a lock, saves after
   *  each change stop too, but opening the app (or coming back to it) still tries once. */
  const autoBlocked = () => status.error?.kind === 'wrong-passcode'
  const changeSavesBlocked = () => autoBlocked() || status.error?.kind === 'rate-limited'
  const autoOn = () => !!passcode() && store.get<boolean>(DEVICE_NS, AUTO_KEY) !== false

  function schedule(delay = debounceMs) {
    if (!autoOn() || changeSavesBlocked()) return
    if (!status.pending) setStatus({ pending: true })
    if (timer) clearTimeout(timer)
    timer = setTimeout(() => void sync('save'), delay)
  }

  const unsubscribe = store.onAnyChange((ns, { key, external }) => {
    // the tab that made a change saves it; the others only see it arrive
    if (importing || external || ns === DEVICE_NS) return
    if (key !== undefined && deps.quiet?.(ns, key)) {
      quietWaiting = true
      return
    }
    schedule()
  })

  return {
    status: () => status,
    subscribe(l: () => void) {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    hasPasscode: () => !!passcode(),
    autoEnabled: () => store.get<boolean>(DEVICE_NS, AUTO_KEY) !== false,
    setAuto(on: boolean) {
      store.set(DEVICE_NS, AUTO_KEY, on)
      setStatus({})
    },
    /** keep the passcode on this device and save straight away (which also checks it) */
    async connect(code: string) {
      store.set(DEVICE_NS, PASSCODE_KEY, code.trim())
      setStatus({ state: 'idle', error: undefined })
      await sync('save')
    },
    /** forget the passcode on this device (the cloud copy stays) */
    disconnect() {
      if (timer) clearTimeout(timer)
      timer = null
      store.delete(DEVICE_NS, PASSCODE_KEY)
      setStatus({ state: 'off', error: undefined, pending: false })
    },
    saveNow: () => sync('save'),
    loadNow: () => sync('load'),
    /** on app open / tab back in view / back online: save (and so also load) if allowed */
    autoSync() {
      if (autoOn() && !autoBlocked()) return sync('save')
      return Promise.resolve()
    },
    /** a change is waiting: save it now (page about to be hidden) */
    flushPending() {
      if ((status.pending || quietWaiting) && autoOn() && !changeSavesBlocked()) return sync('save')
      return Promise.resolve()
    },
    dispose() {
      unsubscribe()
      if (timer) clearTimeout(timer)
    },
  }
}

export type CloudSave = ReturnType<typeof createCloudSave>
