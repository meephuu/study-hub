/**
 * Storage layer types (docs/DESIGN.md §6). Feature code only ever sees `ProgressStore` and the React hooks;
 * where the data lives (localStorage now, Supabase later) is the adapter's business.
 */

/** `<subject or app>/<module>`, e.g. 'toeic/flashcards', 'app/ui' */
export type Namespace = `${string}/${string}`

/** Every record carries its own update time so a backend can do per-record last-write-wins later. */
export interface StoredRecord<T = unknown> {
  v: T
  /** updated at, ISO timestamp with ms */
  u: string
  /** deleted (tombstone, kept so a delete can sync) */
  d?: true
}

export interface NamespaceData {
  schema: number
  records: Record<string, StoredRecord>
}

/** One entry of an append-only log (reviews, answers). Never edited; merged by id on sync/import. */
export interface LogRecord<T = unknown> {
  id: string
  at: string
  device: string
  entry: T
}

/** Where the bytes live. One adapter per backend. */
export interface StorageAdapter {
  listNamespaces(): string[]
  readNamespace(ns: string): NamespaceData | null
  writeNamespace(ns: string, data: NamespaceData): void
  removeNamespace(ns: string): void
  listLogs(ns: string): string[]
  readLog(ns: string, name: string): LogRecord[]
  writeLog(ns: string, name: string, entries: LogRecord[]): void
  /** keep a copy of a namespace before a migration */
  backupNamespace?(ns: string, schema: number, data: NamespaceData): void
  /** another tab (or device, later) changed a namespace */
  onExternalChange?(cb: (ns: string) => void): () => void
  /** approximate bytes used, for Settings */
  bytesUsed?(): number
}

/** A module's record format version and the steps to upgrade older data. */
export interface NamespaceMigrations {
  schema: number
  /** migrations[n] turns schema n records into schema n + 1 records */
  migrations?: Record<number, (records: Record<string, StoredRecord>) => Record<string, StoredRecord>>
}

export interface ProgressFile {
  app: 'study-hub'
  format: 1
  exportedAt: string
  deviceId: string
  namespaces: Record<string, { schema: number; records: Record<string, StoredRecord>; logs: Record<string, LogRecord[]> }>
}

export interface ImportReport {
  mode: 'replace' | 'merge'
  namespaces: number
  recordsWritten: number
  recordsKept: number
  logEntriesAdded: number
}

/** what changed, when known: one record's key; `external` = another tab wrote it */
export interface StoreChange {
  key?: string
  external?: boolean
}

export interface ProgressStore {
  get<T>(ns: Namespace, key: string): T | undefined
  set<T>(ns: Namespace, key: string, value: T): void
  delete(ns: Namespace, key: string): void
  list<T>(ns: Namespace, prefix?: string): Array<[key: string, value: T]>
  append<T>(ns: Namespace, log: string, entry: T): LogRecord<T>
  readLog<T>(ns: Namespace, log: string): LogRecord<T>[]
  subscribe(ns: Namespace, listener: () => void): () => void
  /** called (synchronously) whenever any namespace changes; used by cloud save */
  onAnyChange(listener: (ns: string, change: StoreChange) => void): () => void
  /** changes each time anything in the namespace changes (for memoised selectors) */
  version(ns: Namespace): number
  batch(fn: () => void): void
  /** write pending changes now (also runs on page hide) */
  flush(): void
  /** declare a namespace's schema and migrations; runs them on first read */
  register(nsPattern: string, m: NamespaceMigrations): void
  deviceId(): string
  export(): ProgressFile
  import(file: ProgressFile, mode: 'replace' | 'merge'): ImportReport
  /** delete every namespace whose name starts with prefix ('' = everything) */
  reset(prefix?: string): void
  bytesUsed(): number
}
