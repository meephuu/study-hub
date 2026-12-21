/**
 * Cloud save (DESIGN §6.3): one progress file behind a passcode. Framework-free so the Vercel function
 * (api/progress.ts, Vercel Blob) and the Vite dev stand-in (scripts/vite/devCloudSave.ts, memory) share it.
 * Files under api/_lib are not deployed as functions (leading underscore).
 *
 *   GET  → { file: ProgressFile | null, savedAt }      read what is saved
 *   PUT  → { file: ProgressFile, savedAt }             merge the upload into what is saved, return the result
 *
 * The passcode comes in the `x-sync-passcode` header and is compared in constant time with SYNC_PASSCODE.
 */
import { createHash, timingSafeEqual } from 'node:crypto'
import { looksLikeProgressFile, mergeProgressFiles } from '../../src/lib/sync/mergeFiles.js'
import type { ProgressFile } from '../../src/lib/store/types.js'

/** Vercel's request body limit is 4.5 MB; stay under it. */
export const MAX_BYTES = 4_000_000
export const PASSCODE_HEADER = 'x-sync-passcode'

export interface SavedBlob {
  text: string
  /** changes on every write; used for compare-and-swap */
  etag: string
}

export interface ProgressStorage {
  read(): Promise<SavedBlob | null>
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
  deps: { passcode: string | undefined; storage: ProgressStorage | null; limiter: Limiter },
): Promise<ProgressResponse> {
  if (req.method !== 'GET' && req.method !== 'PUT') return err(405, 'method', 'Use GET or PUT.', { allow: 'GET, PUT' })
  if (!req.secure) return err(403, 'https', 'Cloud save only works over HTTPS.')
  if (!deps.passcode || !deps.storage)
    return err(503, 'not-configured', 'Cloud save is not set up on the server (SYNC_PASSCODE or the Blob store is missing).')

  const wait = deps.limiter.blockedFor(req.ip)
  if (wait > 0) return err(429, 'rate-limited', `Too many wrong passcodes. Try again in ${Math.ceil(wait / 60)} min.`, { 'retry-after': String(wait) })
  if (!req.passcode || !passcodeMatches(req.passcode, deps.passcode)) {
    deps.limiter.miss(req.ip)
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
  let saved: SavedBlob | null = null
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
