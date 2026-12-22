/**
 * Cloud save (DESIGN §6.3): one progress file behind a passcode. Framework-free so the Vercel function
 * (api/progress.ts, Supabase) and the Vite dev stand-in (scripts/vite/devCloudSave.ts, memory) share it.
 * Files under api/_lib are not deployed as functions (leading underscore).
 *
 *   GET  → { file: ProgressFile | null, savedAt }      read what is saved
 *   PUT  → { file: ProgressFile, savedAt }             merge the upload into what is saved, return the result
 *
 * The passcode comes in the `x-sync-passcode` header and is compared in constant time with SYNC_PASSCODE.
 * Two limits on wrong passcodes: a cheap per-address one in memory, and a shared lockout saved in its own row
 * (every address, every server instance): LOCK_MAX misses within LOCK_WINDOW_MS lock cloud save for LOCK_MS.
 * The shared one is what makes a short (6-digit) passcode safe: 10 guesses an hour ≈ 11 years for 10^6 codes.
 */
import { createHash, timingSafeEqual } from 'node:crypto'
import { looksLikeProgressFile, mergeProgressFiles } from '../../src/lib/sync/mergeFiles.js'
import type { ProgressFile } from '../../src/lib/store/types.js'

/** Vercel's request body limit is 4.5 MB; stay under it. */
export const MAX_BYTES = 4_000_000
export const PASSCODE_HEADER = 'x-sync-passcode'

export interface SavedText {
  text: string
  /** changes on every write; used for compare-and-swap */
  etag: string
}

export interface ProgressStorage {
  read(): Promise<SavedText | null>
  /** write if what is saved still has `etag` (null = nothing saved yet); false when someone else wrote first */
  write(text: string, etag: string | null): Promise<boolean>
}

export interface ProgressRequest {
  method: string
  passcode: string | null
  ip: string
  /** raw body text (PUT) */
  body: string | null
  /** false when the request did not come over HTTPS (production only) */
  secure: boolean
}

export interface ProgressResponse {
  status: number
  body: Record<string, unknown>
  headers?: Record<string, string>
}

/** Wrong-passcode limiter: after `max` misses from one address, refuse for `windowMs`. Per server instance. */
export function createLimiter(max = 5, windowMs = 15 * 60_000, now: () => number = Date.now) {
  const misses = new Map<string, { count: number; until: number }>()
  return {
    blockedFor(ip: string): number {
      const m = misses.get(ip)
      if (!m) return 0
      if (now() > m.until) {
        misses.delete(ip)
        return 0
      }
      return m.count >= max ? Math.ceil((m.until - now()) / 1000) : 0
    },
    miss(ip: string) {
      const m = misses.get(ip)
      if (!m || now() > m.until) misses.set(ip, { count: 1, until: now() + windowMs })
      else m.count++
    },
  }
}
export type Limiter = ReturnType<typeof createLimiter>

const digest = (s: string) => createHash('sha256').update(s, 'utf8').digest()

export const LOCK_MAX = 10
export const LOCK_WINDOW_MS = 60 * 60_000
export const LOCK_MS = 60 * 60_000

interface LockState {
  /** wrong passcodes since windowStart */
  misses: number
  windowStart: number
  lockedUntil: number
}

const readLock = async (lock: ProgressStorage): Promise<{ state: LockState; etag: string | null }> => {
  const saved = await lock.read()
  const empty: LockState = { misses: 0, windowStart: 0, lockedUntil: 0 }
  if (!saved) return { state: empty, etag: null }
  try {
    return { state: { ...empty, ...(JSON.parse(saved.text) as Partial<LockState>) }, etag: saved.etag }
  } catch {
    return { state: empty, etag: saved.etag }
  }
}

/** count one wrong passcode in the shared lock (compare-and-swap, so parallel guesses are all counted) */
async function recordMiss(lock: ProgressStorage, now: number): Promise<LockState> {
  for (let attempt = 0; attempt < 6; attempt++) {
    const { state, etag } = await readLock(lock)
    const fresh = now - state.windowStart > LOCK_WINDOW_MS
    const next: LockState = {
      misses: fresh ? 1 : state.misses + 1,
      windowStart: fresh ? now : state.windowStart,
      lockedUntil: state.lockedUntil,
    }
    if (next.misses >= LOCK_MAX) {
      next.lockedUntil = now + LOCK_MS
      next.misses = 0
      next.windowStart = now
    }
    if (await lock.write(JSON.stringify(next), etag)) return next
  }
  // could not write (heavy contention): fail closed for this request
  return { misses: 0, windowStart: now, lockedUntil: now + LOCK_MS }
}

const lockedErr = (until: number, now: number) => {
  const secs = Math.max(1, Math.ceil((until - now) / 1000))
  return err(429, 'rate-limited', `Too many wrong passcodes. Cloud save is locked for ${Math.ceil(secs / 60)} min.`, {
    'retry-after': String(secs),
  })
}

/** Constant-time compare (hashing first makes both sides the same length). */
export function passcodeMatches(given: string, expected: string): boolean {
  return timingSafeEqual(digest(given), digest(expected))
}

const err = (status: number, error: string, message: string, headers?: Record<string, string>): ProgressResponse => ({
  status,
  body: { error, message },
  headers,
})

export async function handleProgress(
  req: ProgressRequest,
  deps: {
    passcode: string | undefined
    storage: ProgressStorage | null
    /** the shared lockout's own saved file */
    lock: ProgressStorage | null
    limiter: Limiter
    now?: () => number
  },
): Promise<ProgressResponse> {
  const now = (deps.now ?? Date.now)()
  if (req.method !== 'GET' && req.method !== 'PUT') return err(405, 'method', 'Use GET or PUT.', { allow: 'GET, PUT' })
  if (!req.secure) return err(403, 'https', 'Cloud save only works over HTTPS.')
  if (!deps.passcode || !deps.storage || !deps.lock) {
    const missing = [!deps.passcode && 'SYNC_PASSCODE', (!deps.storage || !deps.lock) && 'SUPABASE_URL or SUPABASE_SECRET_KEY'].filter(Boolean).join(' and ')
    return err(503, 'not-configured', `Cloud save is not set up on the server (missing: ${missing}).`)
  }

  const wait = deps.limiter.blockedFor(req.ip)
  if (wait > 0) return err(429, 'rate-limited', `Too many wrong passcodes. Try again in ${Math.ceil(wait / 60)} min.`, { 'retry-after': String(wait) })
  // while locked, nobody gets in, not even with the right passcode (so guesses during a lock are worthless)
  const { state } = await readLock(deps.lock)
  if (state.lockedUntil > now) return lockedErr(state.lockedUntil, now)
  if (!req.passcode || !passcodeMatches(req.passcode, deps.passcode)) {
    deps.limiter.miss(req.ip)
    const next = await recordMiss(deps.lock, now)
    if (next.lockedUntil > now) return lockedErr(next.lockedUntil, now)
    return err(401, 'wrong-passcode', 'Wrong passcode.')
  }

  const storage = deps.storage
  const readFile = async (): Promise<{ file: ProgressFile | null; etag: string | null }> => {
    const saved = await storage.read()
    if (!saved) return { file: null, etag: null }
    const parsed: unknown = JSON.parse(saved.text)
    return { file: looksLikeProgressFile(parsed) ? parsed : null, etag: saved.etag }
  }

  if (req.method === 'GET') {
    const { file } = await readFile()
    return { status: 200, body: { file, savedAt: file?.exportedAt ?? null } }
  }

  const body = req.body ?? ''
  if (Buffer.byteLength(body, 'utf8') > MAX_BYTES) return err(413, 'too-large', 'The progress file is too big for cloud save (over 4 MB).')
  let incoming: unknown
  try {
    incoming = JSON.parse(body)
  } catch {
    return err(400, 'bad-file', 'The upload is not JSON.')
  }
  if (!looksLikeProgressFile(incoming)) return err(400, 'bad-file', 'The upload is not a Study Hub progress file.')

  // read → merge → write only if nobody wrote in between; retry a few times if they did
  for (let attempt = 0; attempt < 4; attempt++) {
    const { file: current, etag } = await readFile()
    const merged = current ? mergeProgressFiles(current, incoming) : incoming
    const text = JSON.stringify(merged)
    if (Buffer.byteLength(text, 'utf8') > MAX_BYTES) return err(413, 'too-large', 'The saved progress would be over 4 MB.')
    if (await storage.write(text, etag)) return { status: 200, body: { file: merged, savedAt: merged.exportedAt } }
  }
  return err(409, 'busy', 'Another device was saving at the same time. Try again.')
}

/** In-memory storage for the dev stand-in and tests. */
export function createMemoryStorage(): ProgressStorage & { peek(): string | null } {
  let saved: SavedText | null = null
  let n = 0
  return {
    async read() {
      return saved
    },
    async write(text, etag) {
      if ((saved?.etag ?? null) !== etag) return false
      saved = { text, etag: `m${++n}` }
      return true
    },
    peek: () => saved?.text ?? null,
  }
}
