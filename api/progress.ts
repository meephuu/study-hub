/**
 * Vercel function: cloud save of the progress file (DESIGN §6.3). Logic in ./_lib/progressHandler.ts.
 * Needs SYNC_PASSCODE (Phu's passcode) and a connected Vercel Blob store, which adds BLOB_READ_WRITE_TOKEN
 * (token) or BLOB_STORE_ID (newer stores, signed in with Vercel's OIDC token); @vercel/blob reads either. The file is a private blob; only this function can read it.
 */
import { BlobPreconditionFailedError, get, put } from '@vercel/blob'
import { createLimiter, handleProgress, PASSCODE_HEADER, type ProgressStorage } from './_lib/progressHandler.js'

// preview deploys keep their own copy, like their own browser storage (DESIGN §8)
const env = process.env.VERCEL_ENV ?? 'production'
const suffix = env === 'production' ? '' : `-${env}`
const PATHNAME = `study-hub/progress${suffix}.json`
const LOCK_PATHNAME = `study-hub/lock${suffix}.json`
const limiter = createLimiter()

const blobStorage = (pathname: string): ProgressStorage => ({
  async read() {
    const res = await get(pathname, { access: 'private', useCache: false })
    if (!res || res.statusCode !== 200) return null
    return { text: await new Response(res.stream).text(), etag: res.blob.etag }
  },
  async write(text, etag) {
    try {
      await put(pathname, text, {
        access: 'private',
        contentType: 'application/json',
        addRandomSuffix: false,
        cacheControlMaxAge: 60,
        ...(etag ? { ifMatch: etag } : { allowOverwrite: false }),
      })
      return true
    } catch (e) {
      // someone wrote first (etag changed), or the first file was created meanwhile
      if (e instanceof BlobPreconditionFailedError) return false
      if (!etag && e instanceof Error && /exist/i.test(e.message)) return false
      throw e
    }
  },
})
const progressBlob = blobStorage(PATHNAME)
const lockBlob = blobStorage(LOCK_PATHNAME)

const hasBlob = () => !!(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID)

async function handle(request: Request): Promise<Response> {
  try {
    return await respond(request)
  } catch (e) {
    console.error('cloud save failed', e)
    return Response.json({ error: 'server', message: 'The cloud save server had a problem. Try again later.' }, { status: 500 })
  }
}

async function respond(request: Request): Promise<Response> {
  const h = request.headers
  const res = await handleProgress(
    {
      method: request.method,
      passcode: h.get(PASSCODE_HEADER),
      ip: (h.get('x-forwarded-for') ?? '').split(',')[0].trim() || h.get('x-real-ip') || 'unknown',
      body: request.method === 'PUT' ? await request.text() : null,
      secure: (h.get('x-forwarded-proto') ?? 'https') === 'https',
    },
    {
      passcode: process.env.SYNC_PASSCODE,
      storage: hasBlob() ? progressBlob : null,
      lock: hasBlob() ? lockBlob : null,
      limiter,
    },
  )
  return Response.json(res.body, { status: res.status, headers: { 'cache-control': 'no-store', ...res.headers } })
}

export const GET = handle
export const PUT = handle
