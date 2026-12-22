/** The app's one cloud-save instance (DESIGN §6.3) and its React hook. Started from main.tsx. */
import { useSyncExternalStore } from 'react'
import { ProgressFileSchema } from '@/lib/content/schemas'
import { store, type ProgressFile } from '@/lib/store'
import { createCloudSave } from '@/lib/sync/cloudSave'
import { NAV_NS, SETTINGS_NS } from './ui'

export const cloudSave = createCloudSave({
  store,
  fetch: (...a) => fetch(...a),
  validate: (x) => {
    const r = ProgressFileSchema.safeParse(x)
    return r.success ? (r.data as ProgressFile) : null
  },
  // "Last backup" describes this browser's own downloads
  keepLocal: [[SETTINGS_NS, 'lastBackupAt']],
  // where you were (scroll position, last page, last chapter) changes all the time while reading
  quiet: (ns, key) => ns === NAV_NS || (ns.endsWith('/summary') && (key === 'last' || key.startsWith('pos:'))),
})

/** save on open, when the tab comes back after a while, when back online; save a waiting change when hidden */
export function startCloudSave() {
  void cloudSave.autoSync()
  let hiddenAt = 0
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      hiddenAt = Date.now()
      void cloudSave.flushPending()
    } else if (Date.now() - hiddenAt > 60_000) void cloudSave.autoSync()
  })
  window.addEventListener('online', () => void cloudSave.autoSync())
}

export function useCloudStatus() {
  return useSyncExternalStore(cloudSave.subscribe, cloudSave.status)
}
