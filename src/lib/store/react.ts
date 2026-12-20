/** React side of the store: `useSyncExternalStore` under the hood (the template's quiz-store pattern). */
import { useCallback, useMemo, useRef, useSyncExternalStore } from 'react'
import type { Namespace, ProgressStore } from './types'

export function makeHooks(store: ProgressStore) {
  /** One record. Returns [value, setValue]; setting `undefined` deletes the record. */
  function useProgress<T>(ns: Namespace, key: string): [T | undefined, (v: T | undefined) => void] {
    const subscribe = useCallback((cb: () => void) => store.subscribe(ns, cb), [ns])
    const value = useSyncExternalStore(subscribe, () => store.get<T>(ns, key))
    const setValue = useCallback(
      (v: T | undefined) => (v === undefined ? store.delete(ns, key) : store.set(ns, key, v)),
      [ns, key],
    )
    return [value, setValue]
  }

  /** All records of a namespace whose key starts with `prefix` (memoised per namespace version). */
  function useProgressList<T>(ns: Namespace, prefix = ''): Array<[string, T]> {
    const subscribe = useCallback((cb: () => void) => store.subscribe(ns, cb), [ns])
    const version = useSyncExternalStore(subscribe, () => store.version(ns))
    return useMemo(
      () => store.list<T>(ns, prefix),
      // eslint-disable-next-line react-hooks/exhaustive-deps -- version is the change signal
      [ns, prefix, version],
    )
  }

  /** Re-render when anything in the namespaces changes; returns a number that changes with them. */
  function useNamespaceVersion(...nss: Namespace[]): number {
    const key = nss.join('|')
    const ref = useRef(nss)
    ref.current = nss
    const subscribe = useCallback((cb: () => void) => {
      const offs = ref.current.map((n) => store.subscribe(n, cb))
      return () => offs.forEach((o) => o())
      // eslint-disable-next-line react-hooks/exhaustive-deps -- key identifies the namespace list
    }, [key])
    return useSyncExternalStore(subscribe, () => ref.current.reduce((a, n) => a + store.version(n), 0))
  }

  return { useProgress, useProgressList, useNamespaceVersion }
}
