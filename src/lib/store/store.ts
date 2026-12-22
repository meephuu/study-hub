/**
 * The progress store (docs/DESIGN.md §6.1). In-memory cache over a StorageAdapter:
 * reads are synchronous, writes are debounced (100 ms) and batched per namespace.
 */
import type {
  ImportReport,
  LogRecord,
  Namespace,
  NamespaceData,
  NamespaceMigrations,
  ProgressFile,
  ProgressStore,
  StorageAdapter,
  StoreChange,
  StoredRecord,
} from './types'

const FLUSH_MS = 100
const DEVICE_NS = 'app/device'

const now = () => new Date().toISOString()
const uid = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`

/** pattern 'flashcards' matches '<anything>/flashcards'; a full 'app/ui' matches only itself */
const matches = (pattern: string, ns: string) => (pattern.includes('/') ? pattern === ns : ns.endsWith('/' + pattern))

/** Merge two record maps: per record, the newer `u` wins (the same rule sync will use). */
export function mergeRecords(
  a: Record<string, StoredRecord>,
  b: Record<string, StoredRecord>,
): { records: Record<string, StoredRecord>; written: number; kept: number } {
  const records = { ...a }
  let written = 0
  let kept = 0
  for (const [k, rec] of Object.entries(b)) {
    const cur = records[k]
    if (!cur || rec.u > cur.u) {
      records[k] = rec
      written++
    } else kept++
  }
  return { records, written, kept }
}

/** Union of two logs by id, ordered by time. */
export function mergeLogs(a: LogRecord[], b: LogRecord[]): { entries: LogRecord[]; added: number } {
  const ids = new Set(a.map((e) => e.id))
  const extra = b.filter((e) => !ids.has(e.id))
  const entries = [...a, ...extra].sort((x, y) => (x.at < y.at ? -1 : x.at > y.at ? 1 : 0))
  return { entries, added: extra.length }
}

export function createStore(adapter: StorageAdapter): ProgressStore {
  const cache = new Map<string, NamespaceData>()
  const logs = new Map<string, LogRecord[]>()
  const versions = new Map<string, number>()
  const listeners = new Map<string, Set<() => void>>()
  const anyListeners = new Set<(ns: string, change: StoreChange) => void>()
  const dirtyNs = new Set<string>()
  const dirtyLogs = new Set<string>()
  const registry: [string, NamespaceMigrations][] = []
  let batchDepth = 0
  const pendingNotify = new Set<string>()
  let timer: ReturnType<typeof setTimeout> | null = null

  const logKey = (ns: string, name: string) => `${ns}\u0000${name}`

  function schemaFor(ns: string): NamespaceMigrations {
    for (const [p, m] of registry) if (matches(p, ns)) return m
    return { schema: 1 }
  }

  function load(ns: string): NamespaceData {
    let data = cache.get(ns)
    if (data) return data
    const stored = adapter.readNamespace(ns)
    const target = schemaFor(ns)
    if (!stored) {
      data = { schema: target.schema, records: {} }
    } else if (stored.schema < target.schema) {
      // run migrations once, keep a backup of the old version
      adapter.backupNamespace?.(ns, stored.schema, stored)
      let records = stored.records
      for (let s = stored.schema; s < target.schema; s++) {
        const step = target.migrations?.[s]
        if (step) records = step(records)
      }
      data = { schema: target.schema, records }
      dirtyNs.add(ns)
      scheduleFlush()
    } else {
      data = stored
    }
    cache.set(ns, data)
    return data
  }

  function loadLog(ns: string, name: string): LogRecord[] {
    const k = logKey(ns, name)
    let l = logs.get(k)
    if (!l) {
      l = adapter.readLog(ns, name)
      logs.set(k, l)
    }
    return l
  }

  function scheduleFlush() {
    if (timer) return
    timer = setTimeout(flush, FLUSH_MS)
  }

  function flush() {
    if (timer) clearTimeout(timer)
    timer = null
    for (const ns of dirtyNs) {
      const d = cache.get(ns)
      if (d) adapter.writeNamespace(ns, d)
    }
    dirtyNs.clear()
    for (const k of dirtyLogs) {
      const [ns, name] = k.split('\u0000')
      adapter.writeLog(ns, name, logs.get(k) ?? [])
    }
    dirtyLogs.clear()
  }

  function notify(ns: string, change: StoreChange = {}) {
    versions.set(ns, (versions.get(ns) ?? 0) + 1)
    anyListeners.forEach((l) => l(ns, change))
    if (batchDepth > 0) {
      pendingNotify.add(ns)
      return
    }
    listeners.get(ns)?.forEach((l) => l())
  }

  function changed(ns: string, key?: string) {
    dirtyNs.add(ns)
    scheduleFlush()
    notify(ns, { key })
  }

  function writeRecord(ns: string, key: string, rec: StoredRecord) {
    const d = load(ns)
    // replace the records object so snapshots taken by React stay immutable
    d.records = { ...d.records, [key]: rec }
    changed(ns, key)
  }

  adapter.onExternalChange?.((ns) => {
    // another tab wrote this namespace: drop our copy and re-read
    cache.delete(ns)
    for (const k of [...logs.keys()]) if (k.startsWith(ns + '\u0000')) logs.delete(k)
    notify(ns, { external: true })
  })

  if (typeof window !== 'undefined') {
    window.addEventListener('pagehide', flush)
    document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && flush())
  }

  const store: ProgressStore = {
    get<T>(ns: Namespace, key: string) {
      const r = load(ns).records[key]
      return r && !r.d ? (r.v as T) : undefined
    },
    set<T>(ns: Namespace, key: string, value: T) {
      writeRecord(ns, key, { v: value, u: now() })
    },
    delete(ns: Namespace, key: string) {
      const r = load(ns).records[key]
      if (!r || r.d) return
      writeRecord(ns, key, { v: null, u: now(), d: true })
    },
    list<T>(ns: Namespace, prefix = '') {
      return Object.entries(load(ns).records)
        .filter(([k, r]) => !r.d && k.startsWith(prefix))
        .map(([k, r]) => [k, r.v as T] as [string, T])
    },
    append<T>(ns: Namespace, name: string, entry: T) {
      const rec: LogRecord<T> = { id: uid(), at: now(), device: store.deviceId(), entry }
      const k = logKey(ns, name)
      logs.set(k, [...loadLog(ns, name), rec])
      dirtyLogs.add(k)
      scheduleFlush()
      notify(ns)
      return rec
    },
    readLog<T>(ns: Namespace, name: string) {
      return loadLog(ns, name) as LogRecord<T>[]
    },
    subscribe(ns: Namespace, listener: () => void) {
      let set = listeners.get(ns)
      if (!set) listeners.set(ns, (set = new Set()))
      set.add(listener)
      return () => set!.delete(listener)
    },
    onAnyChange(listener: (ns: string, change: StoreChange) => void) {
      anyListeners.add(listener)
      return () => anyListeners.delete(listener)
    },
    version(ns: Namespace) {
      return versions.get(ns) ?? 0
    },
    batch(fn: () => void) {
      batchDepth++
      try {
        fn()
      } finally {
        batchDepth--
        if (batchDepth === 0) {
          const nss = [...pendingNotify]
          pendingNotify.clear()
          for (const ns of nss) listeners.get(ns)?.forEach((l) => l())
        }
      }
    },
    flush,
    register(nsPattern: string, m: NamespaceMigrations) {
      registry.push([nsPattern, m])
    },
    deviceId() {
      let id = store.get<string>(DEVICE_NS, 'id')
      if (!id) {
        id = uid()
        store.set(DEVICE_NS, 'id', id)
      }
      return id
    },
    export(): ProgressFile {
      flush()
      const namespaces: ProgressFile['namespaces'] = {}
      for (const ns of adapter.listNamespaces()) {
        if (ns === DEVICE_NS) continue
        const d = load(ns)
        const l: Record<string, LogRecord[]> = {}
        for (const name of adapter.listLogs(ns)) l[name] = loadLog(ns, name)
        namespaces[ns] = { schema: d.schema, records: d.records, logs: l }
      }
      return { app: 'study-hub', format: 1, exportedAt: now(), deviceId: store.deviceId(), namespaces }
    },
    import(file: ProgressFile, mode: 'replace' | 'merge'): ImportReport {
      const report: ImportReport = { mode, namespaces: 0, recordsWritten: 0, recordsKept: 0, logEntriesAdded: 0 }
      store.batch(() => {
        if (mode === 'replace') store.reset()
        for (const [ns, data] of Object.entries(file.namespaces)) {
          if (ns === DEVICE_NS) continue
          report.namespaces++
          const target = schemaFor(ns)
          // imported data from an older schema goes through the same migrations
          let incoming = data.records
          for (let s = data.schema; s < target.schema; s++) {
            const step = target.migrations?.[s]
            if (step) incoming = step(incoming)
          }
          const cur = load(ns)
          const m = mergeRecords(cur.records, incoming)
          cache.set(ns, { schema: target.schema, records: m.records })
          report.recordsWritten += m.written
          report.recordsKept += m.kept
          for (const [name, entries] of Object.entries(data.logs ?? {})) {
            const ml = mergeLogs(loadLog(ns, name), entries)
            logs.set(logKey(ns, name), ml.entries)
            dirtyLogs.add(logKey(ns, name))
            report.logEntriesAdded += ml.added
          }
          changed(ns)
        }
      })
      flush()
      return report
    },
    reset(prefix = '') {
      flush()
      store.batch(() => {
        for (const ns of adapter.listNamespaces()) {
          if (!ns.startsWith(prefix) || ns === DEVICE_NS) continue
          adapter.removeNamespace(ns) // also removes its logs
          cache.delete(ns)
          for (const k of [...logs.keys()]) if (k.startsWith(ns + '\u0000')) logs.delete(k)
          notify(ns)
        }
      })
    },
    bytesUsed() {
      flush()
      return adapter.bytesUsed?.() ?? 0
    },
  }
  return store
}
