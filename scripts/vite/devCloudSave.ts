/**
 * Dev stand-in for the cloud-save function (api/progress.ts): Vite does not run Vercel functions, so
 * `npm run dev` answers /api/progress itself with the same handler and an in-memory store (lost on restart).
 * Passcode: SYNC_PASSCODE from the environment, else `dev-passcode`. SYNC_PASSCODE=off acts like a server
 * that is not set up (to see that error state).
 */
import type { Plugin } from 'vite'
import { createLimiter, createMemoryStorage, handleProgress, PASSCODE_HEADER } from '../../api/_lib/progressHandler'

export function devCloudSave(): Plugin {
  const storage = createMemoryStorage()
  const lock = createMemoryStorage()
  const limiter = createLimiter()
  const passcode = process.env.SYNC_PASSCODE === 'off' ? undefined : (process.env.SYNC_PASSCODE ?? 'dev-passcode')
  return {
    name: 'dev-cloud-save',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/api/progress', async (req, res) => {
        const chunks: Buffer[] = []
        for await (const c of req) chunks.push(c as Buffer)
        const header = req.headers[PASSCODE_HEADER]
        const out = await handleProgress(
          {
            method: req.method ?? 'GET',
            passcode: typeof header === 'string' ? header : null,
            ip: req.socket.remoteAddress ?? 'local',
            body: chunks.length ? Buffer.concat(chunks).toString('utf8') : null,
            secure: true, // localhost
          },
          { passcode, storage, lock, limiter },
        )
        res.statusCode = out.status
        res.setHeader('content-type', 'application/json')
        res.setHeader('cache-control', 'no-store')
        for (const [k, v] of Object.entries(out.headers ?? {})) res.setHeader(k, v)
        res.end(JSON.stringify(out.body))
      })
    },
  }
}
