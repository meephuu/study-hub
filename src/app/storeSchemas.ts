/**
 * Record-format versions for every store namespace (DESIGN §6.2). Registered once at startup, before the
 * first read. When a module changes what it saves: bump its `schema` and add `migrations[old]`, which turns
 * the old records into the new shape; the store keeps a backup of the old copy (`…:backup:<n>`).
 */
import { store } from '@/lib/store'
import { MODULES } from '@/modules/registry'
import { NAV_NS, SETTINGS_NS, UI_NS } from './ui'

export function registerStoreSchemas() {
  // per subject: '<subject>/<module namespace>' (a pattern without '/' matches any subject)
  for (const m of Object.values(MODULES)) store.register(m.namespace, { schema: m.schema })
  store.register('panel', { schema: 1 })
  // app-wide
  for (const ns of [UI_NS, NAV_NS, SETTINGS_NS]) store.register(ns, { schema: 1 })
}
