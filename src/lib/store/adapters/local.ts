/**
 * localStorage adapter (docs/DESIGN.md §6.2). The only place in `src/` allowed to touch browser storage.
 *
 * Keys:  <prefix><ns>                    { schema, records }
 *        <prefix><ns>:log:<name>         LogRecord[]
 *        <prefix><ns>:backup:<schema>    copy before a migration
 * prefix = 'studyhub:v1:' (production / dev) or 'studyhub-preview:v1:' (Vercel preview deploys),
 * so a preview never touches real progress. index.html reads `<prefix>app/ui` before first paint (theme).
 */
import type { LogRecord, NamespaceData, StorageAdapter } from '../types'

export const STORAGE_PREFIX = import.meta.env.VITE_APP_ENV === 'preview' ? 'studyhub-preview:v1:' : 'studyhub:v1:'

/** False in private modes that block storage; the store then keeps progress in memory only. */
export function localStorageAvailable(): boolean {
  if (typeof window === 'undefined') return false
  try {
    const k = '__studyhub_probe__'
    window.localStorage.setItem(k, '1')
    window.localStorage.removeItem(k)
    return true
  } catch {
    return false
  }
}

function safe<T>(fn: () => T, fallback: T): T {
  try {
    return fn()
  } catch {
    return fallback
  }
}

function parse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback
  try {
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

export function createLocalAdapter(prefix = STORAGE_PREFIX): StorageAdapter {
  const ls = () => window.localStorage
  const keys = () => safe(() => Array.from({ length: ls().length }, (_, i) => ls().key(i)!), [] as string[])
  const write = (k: string, v: unknown) =>
    safe(() => {
      ls().setItem(k, JSON.stringify(v))
      return true
    }, false)

  return {
    listNamespaces() {
      // a namespace may have only logs and no records yet
      const out = new Set<string>()
      for (const k of keys()) {
        if (!k.startsWith(prefix) || k.includes(':backup:')) continue
        out.add(k.slice(prefix.length).split(':log:')[0])
      }
      return [...out]
    },
    readNamespace(ns) {
      const d = parse<NamespaceData | null>(safe(() => ls().getItem(prefix + ns), null), null)
      return d && typeof d === 'object' && d.records ? d : null
    },
    writeNamespace(ns, data) {
      if (!write(prefix + ns, data)) console.warn(`Study Hub: could not save ${ns} (storage full or disabled)`)
    },
    removeNamespace(ns) {
      safe(() => {
        for (const k of keys()) if (k === prefix + ns || k.startsWith(prefix + ns + ':')) ls().removeItem(k)
      }, undefined)
    },
    listLogs(ns) {
      const p = `${prefix}${ns}:log:`
      return keys().filter((k) => k.startsWith(p)).map((k) => k.slice(p.length))
    },
    readLog(ns, name) {
      return parse<LogRecord[]>(safe(() => ls().getItem(`${prefix}${ns}:log:${name}`), null), [])
    },
    writeLog(ns, name, entries) {
      if (!write(`${prefix}${ns}:log:${name}`, entries)) console.warn(`Study Hub: could not save log ${ns}/${name}`)
    },
    backupNamespace(ns, schema, data) {
      write(`${prefix}${ns}:backup:${schema}`, data)
    },
    onExternalChange(cb) {
      const onStorage = (e: StorageEvent) => {
        if (!e.key?.startsWith(prefix)) return
        const rest = e.key.slice(prefix.length)
        cb(rest.split(':')[0])
      }
      window.addEventListener('storage', onStorage)
      return () => window.removeEventListener('storage', onStorage)
    },
    bytesUsed() {
      // UTF-16: 2 bytes per character, keys included
      return keys()
        .filter((k) => k.startsWith(prefix))
        .reduce((n, k) => n + (k.length + (safe(() => ls().getItem(k), '') ?? '').length) * 2, 0)
    },
  }
}
