/**
 * The one storage entry point for feature code:
 *   import { store, useProgress } from '@/lib/store'
 * Swapping localStorage for a backend later changes only the adapter created here.
 */
import { createLocalAdapter, localStorageAvailable } from './adapters/local'
import { createMemoryAdapter } from './adapters/memory'
import { makeHooks } from './react'
import { createStore } from './store'

const adapter = localStorageAvailable() ? createLocalAdapter() : createMemoryAdapter()

export const store = createStore(adapter)
export const { useProgress, useProgressList, useNamespaceVersion } = makeHooks(store)
export type { Namespace, ProgressFile, ImportReport, LogRecord, ProgressStore } from './types'
