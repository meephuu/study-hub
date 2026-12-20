/** Export / import of the progress file (DESIGN §6.4). The store does the merging; this is the file side. */
import { ProgressFileSchema } from '@/lib/content/schemas'
import { SUBJECTS } from '@/lib/content/registry'
import { downloadText } from '@/lib/download'
import { dayOf, today } from '@/lib/dates'
import { store, type ProgressFile } from '@/lib/store'
import { SETTINGS_NS } from './ui'

/** Downloads study-hub-progress-YYYY-MM-DD.json and remembers when. */
export function exportProgress(reason: 'backup' | 'before-replace' = 'backup') {
  const file = store.export()
  const suffix = reason === 'before-replace' ? '-before-import' : ''
  downloadText(`study-hub-progress-${today()}${suffix}.json`, JSON.stringify(file, null, 1))
  store.set(SETTINGS_NS, 'lastBackupAt', file.exportedAt)
  return file
}

export interface FileSummary {
  file: ProgressFile
  exportedOn: string
  /** subject titles (or ids) that have progress in the file, plus 'App settings' */
  areas: string[]
  records: number
  logEntries: number
  /** this browser made the file */
  sameDevice: boolean
}

export type ReadResult = { ok: true; summary: FileSummary } | { ok: false; error: string }

export function readProgressFile(text: string): ReadResult {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    return { ok: false, error: 'This file is not JSON. Pick a study-hub-progress-….json file.' }
  }
  const parsed = ProgressFileSchema.safeParse(raw)
  if (!parsed.success) {
    const first = parsed.error.issues[0]
    return { ok: false, error: `This is not a Study Hub progress file (${first.path.join('.') || 'file'}: ${first.message}).` }
  }
  const file = parsed.data as ProgressFile
  const prefixes = [...new Set(Object.keys(file.namespaces).map((ns) => ns.split('/')[0]))]
  const areas = prefixes
    .map((p) => (p === 'app' ? 'App settings' : (SUBJECTS.find((s) => s.id === p)?.title ?? `${p} (not in this app)`)))
    .sort((a, b) => (a === 'App settings' ? 1 : b === 'App settings' ? -1 : a.localeCompare(b)))
  const ns = Object.values(file.namespaces)
  return {
    ok: true,
    summary: {
      file,
      exportedOn: dayOf(file.exportedAt),
      areas,
      records: ns.reduce((n, x) => n + Object.values(x.records).filter((r) => !r.d).length, 0),
      logEntries: ns.reduce((n, x) => n + Object.values(x.logs).reduce((m, l) => m + l.length, 0), 0),
      sameDevice: file.deviceId === store.deviceId(),
    },
  }
}

export function importProgress(file: ProgressFile, mode: 'merge' | 'replace') {
  if (mode === 'replace') exportProgress('before-replace')
  const lastBackup = store.get<string>(SETTINGS_NS, 'lastBackupAt')
  const report = store.import(file, mode)
  // the backup date describes this browser's downloads, not the imported file's
  if (lastBackup) store.set(SETTINGS_NS, 'lastBackupAt', lastBackup)
  return report
}
