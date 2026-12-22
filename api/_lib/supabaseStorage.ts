/**
 * Cloud-save storage in one Supabase table (supabase/cloud-save.sql), over its REST API: one row per file.
 * `version` goes up by one on every write and is the compare-and-swap tag: an update only touches the row
 * while it still has the version we read, so two devices saving at once never lose each other's changes.
 */
import type { ProgressStorage } from './progressHandler.js'

interface Row {
  body: string
  version: number
}

export function createSupabaseStorage(opts: { url: string; secretKey: string; path: string; fetch?: typeof fetch }): ProgressStorage {
  const doFetch = opts.fetch ?? fetch
  const table = `${opts.url.trim().replace(/\/+$/, '')}/rest/v1/cloud_save`
  const row = `path=eq.${encodeURIComponent(opts.path)}`

  // secret keys (sb_secret_…) are not JWTs: they go in `apikey`, not in `Authorization`
  const call = (query: string, init: { method?: string; body?: string; prefer?: string } = {}) =>
    doFetch(`${table}?${query}`, {
      method: init.method ?? 'GET',
      headers: {
        apikey: opts.secretKey.trim(),
        ...(init.body ? { 'content-type': 'application/json' } : {}),
        ...(init.prefer ? { prefer: init.prefer } : {}),
      },
      body: init.body,
      cache: 'no-store',
    })
  const fail = async (what: string, res: Response): Promise<never> => {
    throw new Error(`Supabase ${what} failed: ${res.status} ${(await res.text()).slice(0, 300)}`)
  }

  return {
    async read() {
      const res = await call(`${row}&select=body,version`)
      if (!res.ok) return fail('read', res)
      const [saved] = (await res.json()) as Row[]
      return saved ? { text: saved.body, etag: String(saved.version) } : null
    },
    async write(text, etag) {
      if (etag === null) {
        const res = await call('', { method: 'POST', body: JSON.stringify({ path: opts.path, body: text }), prefer: 'return=minimal' })
        if (res.status === 409) return false // the row was created meanwhile
        return res.ok || fail('insert', res)
      }
      const res = await call(`${row}&version=eq.${encodeURIComponent(etag)}&select=version`, {
        method: 'PATCH',
        body: JSON.stringify({ body: text, version: Number(etag) + 1, updated_at: new Date().toISOString() }),
        prefer: 'return=representation',
      })
      if (!res.ok) return fail('update', res)
      // no row came back: someone wrote first, so the version no longer matched
      return ((await res.json()) as unknown[]).length === 1
    },
  }
}
