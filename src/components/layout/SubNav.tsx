/**
 * A module's own menu, shown by the shell (DESIGN §2.2, M3 change): on desktop as a second column right next to
 * the main sidebar; below 1100 px inside the drawer, under the module's section. The Summary module uses it for
 * its chapter menu. The shell provides two empty slots; a page fills them through portals.
 */
import { createContext, useContext, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

export interface SubNavSlots {
  column: HTMLElement | null
  drawer: HTMLElement | null
  /** close the drawer after a pick (no-op on desktop) */
  closeDrawer: () => void
}

export const SubNavContext = createContext<SubNavSlots>({ column: null, drawer: null, closeDrawer: () => {} })

export type SubNavPlace = 'column' | 'drawer'

/** Renders `children(place)` into the desktop column and into the drawer. */
export function SubNav({ label, children }: { label: string; children: (place: SubNavPlace, closeDrawer: () => void) => ReactNode }) {
  const { column, drawer, closeDrawer } = useContext(SubNavContext)
  return (
    <>
      {column && createPortal(<nav aria-label={label}>{children('column', () => {})}</nav>, column)}
      {drawer && createPortal(children('drawer', closeDrawer), drawer)}
    </>
  )
}
