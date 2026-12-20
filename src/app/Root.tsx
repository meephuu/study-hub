import { Outlet, ScrollRestoration } from 'react-router'
import { AppShell } from '@/components/layout/AppShell'
import { useApplyTheme } from './ui'

/** Layout route for every page: theme sync + the shell. */
export function Root() {
  useApplyTheme()
  return (
    <AppShell>
      <Outlet />
      <ScrollRestoration />
    </AppShell>
  )
}
