/** In-memory adapter: unit tests, and a fallback when browser storage is unavailable. */
import type { LogRecord, NamespaceData, StorageAdapter } from '../types'

export function createMemoryAdapter(): StorageAdapter & { dump(): Record<string, unknown> } {
  const ns = new Map<string, string>()
  const logs = new Map<string, string>()
  const backups = new Map<string, string>()
  return {
    listNamespaces: () => [...new Set([...ns.keys(), ...[...logs.keys()].map((k) => k.slice(0, k.lastIndexOf(':')))])],
    readNamespace: (n) => (ns.has(n) ? (JSON.parse(ns.get(n)!) as NamespaceData) : null),
    writeNamespace: (n, d) => void ns.set(n, JSON.stringify(d)),
    removeNamespace: (n) => {
      ns.delete(n)
      for (const k of [...logs.keys()]) if (k.startsWith(n + ':')) logs.delete(k)
    },
    listLogs: (n) => [...logs.keys()].filter((k) => k.startsWith(n + ':')).map((k) => k.slice(n.length + 1)),
    readLog: (n, name) => (logs.has(`${n}:${name}`) ? (JSON.parse(logs.get(`${n}:${name}`)!) as LogRecord[]) : []),
    writeLog: (n, name, e) => void logs.set(`${n}:${name}`, JSON.stringify(e)),
    backupNamespace: (n, schema, d) => void backups.set(`${n}:${schema}`, JSON.stringify(d)),
    bytesUsed: () => [...ns.values(), ...logs.values()].reduce((a, s) => a + s.length * 2, 0),
    dump: () => ({
      ns: Object.fromEntries(ns),
      logs: Object.fromEntries(logs),
      backups: Object.fromEntries(backups),
    }),
  }
}
