import { useRef, useState, type ChangeEvent } from 'react'
import { Button } from '@/components/ui/Button'
import { Sheet } from '@/components/ui/Sheet'
import { SUBJECTS } from '@/lib/content/registry'
import { dayOf, daysBetween, formatShort, today } from '@/lib/dates'
import { store, useNamespaceVersion, useProgress, type ImportReport } from '@/lib/store'
import type { ThemeMode } from '@/styles/themes'
import { exportProgress, importProgress, readProgressFile, type FileSummary } from '../progressFile'
import { usePageTitle } from '../title'
import { SETTINGS_NS, useThemeMode } from '../ui'
import styles from './Settings.module.css'

const MODES: [ThemeMode, string][] = [
  ['light', 'Light'],
  ['dark', 'Dark'],
  ['auto', 'Follow system'],
]

export function Settings() {
  usePageTitle('Settings')
  const [mode, setMode] = useThemeMode()
  return (
    <div className={styles.page}>
      <h1 className={styles.h1}>Settings</h1>
      <section className={styles.panel}>
        <h2>Appearance</h2>
        <div className={styles.seg} role="group" aria-label="Theme">
          {MODES.map(([m, label]) => (
            <button key={m} aria-pressed={mode === m} onClick={() => setMode(m)}>
              {label}
            </button>
          ))}
        </div>
        <p className="small">Light is the default. Dark mode uses a black background.</p>
      </section>
      <BackupPanel />
      <ResetPanel />
    </div>
  )
}

/* ---------------- backup: export + import ---------------- */

function lastBackupText(iso: string | undefined): string {
  if (!iso) return 'Never'
  const d = daysBetween(dayOf(iso), today())
  return d <= 0 ? 'Today' : d === 1 ? 'Yesterday' : `${d} days ago (${formatShort(dayOf(iso))})`
}

function kb(bytes: number) {
  return bytes < 1024 ? `${bytes} B` : bytes < 1024 * 1024 ? `${(bytes / 1024).toFixed(1)} KB` : `${(bytes / 1024 / 1024).toFixed(2)} MB`
}

function BackupPanel() {
  const [lastBackup] = useProgress<string>(SETTINGS_NS, 'lastBackupAt')
  const input = useRef<HTMLInputElement>(null)
  const [error, setError] = useState<string>()
  const [pending, setPending] = useState<FileSummary>()
  const [report, setReport] = useState<ImportReport>()
  useNamespaceVersion(SETTINGS_NS)

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    setReport(undefined)
    const r = readProgressFile(await f.text())
    if (r.ok) {
      setError(undefined)
      setPending(r.summary)
    } else setError(r.error)
  }

  const run = (m: 'merge' | 'replace') => {
    if (!pending) return
    setReport(importProgress(pending.file, m))
    setPending(undefined)
  }

  return (
    <section className={styles.panel}>
      <h2>Progress backup</h2>
      <p className={styles.lead}>
        Your progress is saved in this browser only. Export a file to keep a copy or to move it to your phone, then import it there.
      </p>
      <dl className={styles.dl}>
        <dt>Last backup</dt>
        <dd>{lastBackupText(lastBackup)}</dd>
        <dt>Stored here</dt>
        <dd className="num">{kb(store.bytesUsed())}</dd>
      </dl>
      <div className={styles.row} style={{ marginTop: 16 }}>
        <Button onClick={() => exportProgress()}>Export progress</Button>
        <Button variant="ghost" onClick={() => input.current?.click()}>
          Import a file…
        </Button>
        <input ref={input} type="file" accept="application/json,.json" hidden onChange={onFile} />
      </div>
      {error && (
        <p className={`${styles.report} ${styles.danger}`} role="alert">
          {error}
        </p>
      )}
      {report && (
        <p className={styles.report} role="status">
          Imported ({report.mode}): {report.recordsWritten} {report.recordsWritten === 1 ? 'record' : 'records'} updated
          {report.mode === 'merge' && `, ${report.recordsKept} newer ones kept from this browser`}, {report.logEntriesAdded} history{' '}
          {report.logEntriesAdded === 1 ? 'entry' : 'entries'} added.
        </p>
      )}
      <Sheet open={!!pending} onClose={() => setPending(undefined)} title="Import progress">
        {pending && (
          <div className={styles.sheetBody}>
            <dl className={styles.dl}>
              <dt>Exported</dt>
              <dd>
                {formatShort(pending.exportedOn)}
                {pending.sameDevice ? ' · from this browser' : ''}
              </dd>
              <dt>Contains</dt>
              <dd>{pending.areas.join(', ') || 'nothing'}</dd>
              <dt>Size</dt>
              <dd className="num">
                {pending.records} {pending.records === 1 ? 'record' : 'records'} · {pending.logEntries} history{' '}
                {pending.logEntries === 1 ? 'entry' : 'entries'}
              </dd>
            </dl>
            <p className="small">
              <b>Merge</b> keeps whichever copy of each item is newer and joins the histories (safe). <b>Replace</b> makes this browser exactly
              like the file; a backup of what is here now downloads first.
            </p>
            <div className={styles.row}>
              <Button onClick={() => run('merge')}>Merge</Button>
              <Button variant="ghost" onClick={() => run('replace')}>
                Replace
              </Button>
              <Button variant="quiet" onClick={() => setPending(undefined)}>
                Cancel
              </Button>
            </div>
          </div>
        )}
      </Sheet>
    </section>
  )
}

/* ---------------- reset ---------------- */

function ResetPanel() {
  const [target, setTarget] = useState<{ prefix: string; label: string }>()
  const [done, setDone] = useState<string>()
  const confirm = () => {
    if (!target) return
    store.reset(target.prefix)
    setDone(`${target.label}: progress deleted.`)
    setTarget(undefined)
  }
  return (
    <section className={styles.panel}>
      <h2>Reset progress</h2>
      <p className={styles.lead}>Deletes saved progress from this browser. Content is not affected. Export first if you might want it back.</p>
      <div className={styles.row}>
        {SUBJECTS.map((s) => (
          <Button key={s.id} variant="ghost" size="sm" onClick={() => setTarget({ prefix: `${s.id}/`, label: s.shortTitle })}>
            Reset {s.shortTitle}
          </Button>
        ))}
        <Button variant="quiet" size="sm" className={styles.danger} onClick={() => setTarget({ prefix: '', label: 'Everything' })}>
          Reset everything
        </Button>
      </div>
      {done && (
        <p className={styles.report} role="status">
          {done}
        </p>
      )}
      <Sheet open={!!target} onClose={() => setTarget(undefined)} title="Delete progress?">
        {target && (
          <div className={styles.sheetBody}>
            <p>
              {target.prefix
                ? `All saved progress for ${target.label} (reviews, answers, reading position, plan check-offs) will be deleted from this browser.`
                : 'All saved progress and settings in this browser will be deleted.'}{' '}
              This can't be undone.
            </p>
            <div className={styles.row}>
              <Button onClick={confirm} className={styles.dangerBtn}>
                Delete
              </Button>
              <Button variant="ghost" onClick={() => exportProgress()}>
                Export first
              </Button>
              <Button variant="quiet" onClick={() => setTarget(undefined)}>
                Cancel
              </Button>
            </div>
          </div>
        )}
      </Sheet>
    </section>
  )
}
