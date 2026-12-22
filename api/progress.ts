/**
 * Vercel function: cloud save of the progress file (DESIGN §6.3). Logic in ./_lib/progressHandler.ts.
 * Needs SYNC_PASSCODE (Phu's passcode), SUPABASE_URL and SUPABASE_SECRET_KEY, and the table from
 * supabase/cloud-save.sql. The secret key stays on the server; browsers only ever talk to this function.
 */
import { createLimiter, handleProgress, PASSCODE_HEADER } from './_lib/progressHandler.js'
import { createSupabaseStorage } from './_lib/supabaseStorage.js'

// preview deploys keep their own copy, like their own browser storage (DESIGN §8)
const env = process.env.VERCEL_ENV ?? 'production'
const suffix = env === 'production' ? '' : `-${env}`
const limiter = createLimiter()

const url = process.env.SUPABASE_URL
const secretKey = process.env.SUPABASE_SECRET_KEY
const file = (name: string) => (url && secretKey ? createSupabaseStorage({ url, secretKey, path: `study-hub/${name}${suffix}.json` }) : null)
const progressFile = file('progress')
const lockFile = file('lock')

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
      storage: progressFile,
      lock: lockFile,
      limiter,
    },
  )
  return Response.json(res.body, { status: res.status, headers: { 'cache-control': 'no-store', ...res.headers } })
}

export const GET = handle
export const PUT = handle
