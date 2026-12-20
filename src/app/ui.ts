/** UI preferences that follow Phu across devices once sync exists (namespace `app/ui`). */
import { useEffect } from 'react'
import { store, useProgress } from '@/lib/store'
import { applyThemeMode, type ThemeMode } from '@/styles/themes'

export const UI_NS = 'app/ui' as const
export const NAV_NS = 'app/nav' as const
export const SETTINGS_NS = 'app/settings' as const

export const getThemeMode = (): ThemeMode => store.get<ThemeMode>(UI_NS, 'theme') ?? 'light'

export function useThemeMode(): [ThemeMode, (m: ThemeMode) => void] {
  const [mode, setMode] = useProgress<ThemeMode>(UI_NS, 'theme')
  return [mode ?? 'light', setMode]
}

/** Keeps <html data-theme> in step with the saved preference (also when another tab changes it). */
export function useApplyTheme() {
  const [mode] = useThemeMode()
  useEffect(() => applyThemeMode(mode), [mode])
}

export function useSidebarCollapsed(): [boolean, (v: boolean) => void] {
  const [v, set] = useProgress<boolean>(UI_NS, 'sidebarCollapsed')
  return [v ?? false, (x) => set(x)]
}
