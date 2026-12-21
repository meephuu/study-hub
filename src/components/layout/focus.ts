/**
 * Full-screen task mode (DESIGN §2.2 "Focus"): no sidebar, chapter menu, top bar or bottom tabs. A route can ask
 * for it with `handle: { focus: true }`; a page inside a module's own <Routes> (quiz set, retry session) calls
 * `useFocusMode()`. The shell keeps its tree and only hides the chrome, so the page never remounts.
 */
import { useEffect, useSyncExternalStore } from 'react'

let count = 0
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

export function useFocusMode(on = true) {
  useEffect(() => {
    if (!on) return
    count++
    emit()
    return () => {
      count--
      emit()
    }
  }, [on])
}

export function useFocusRequested(): boolean {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
    () => count > 0,
  )
}
