/**
 * Merge two progress files with the same rule as Import → Merge (DESIGN §6.4): per record the newer `u` wins,
 * logs are a union by id. Pure and dependency-free, so the cloud-save function (api/progress.ts) can run it too:
 * the server merges every upload into what it already holds, so laptop and phone never overwrite each other.
 *
 * Imports carry `.js` extensions because Vercel compiles api/ with Node's ESM resolution.
 */
import { mergeLogs, mergeRecords } from '../store/store.js'
import type { ProgressFile } from '../store/types.js'

type Ns = ProgressFile['namespaces'][string]

function mergeNamespace(a: Ns, b: Ns): Ns {
  // different record-format versions: keep the newer format's records (the app migrates older ones on import);
  // logs are plain entries and are always unioned
  const records =
    a.schema === b.schema ? mergeRecords(a.records, b.records).records : a.schema > b.schema ? a.records : b.records
  const logs: Ns['logs'] = { ...a.logs }
  for (const [name, entries] of Object.entries(b.logs ?? {})) logs[name] = mergeLogs(logs[name] ?? [], entries).entries
  return { schema: Math.max(a.schema, b.schema), records, logs }
}

/** `incoming` merged into `base`. The result carries the newer export time and the uploader's device id. */
export function mergeProgressFiles(base: ProgressFile, incoming: ProgressFile): ProgressFile {
  const namespaces: ProgressFile['namespaces'] = { ...base.namespaces }
  for (const [ns, data] of Object.entries(incoming.namespaces)) {
    namespaces[ns] = namespaces[ns] ? mergeNamespace(namespaces[ns], data) : data
  }
  return {
    app: 'study-hub',
    format: 1,
    exportedAt: base.exportedAt > incoming.exportedAt ? base.exportedAt : incoming.exportedAt,
    deviceId: incoming.deviceId,
    namespaces,
  }
}

/** Cheap shape check for the server (the app checks the full zod schema before importing). */
export function looksLikeProgressFile(x: unknown): x is ProgressFile {
  if (!x || typeof x !== 'object') return false
  const f = x as Record<string, unknown>
  if (f.app !== 'study-hub' || f.format !== 1 || typeof f.exportedAt !== 'string' || typeof f.deviceId !== 'string') return false
  if (!f.namespaces || typeof f.namespaces !== 'object' || Array.isArray(f.namespaces)) return false
  for (const [ns, v] of Object.entries(f.namespaces as Record<string, unknown>)) {
    if (!/^[^/]+\/[^/]+$/.test(ns) || !v || typeof v !== 'object') return false
    const n = v as Record<string, unknown>
    if (typeof n.schema !== 'number' || !n.records || typeof n.records !== 'object' || !n.logs || typeof n.logs !== 'object') return false
    for (const l of Object.values(n.logs as Record<string, unknown>)) if (!Array.isArray(l)) return false
  }
  return true
}
