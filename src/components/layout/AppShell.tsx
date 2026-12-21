import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { useLocation, useMatches, useNavigate } from 'react-router'
import { useSidebarCollapsed } from '@/app/ui'
import { findSubject } from '@/lib/content/registry'
import { setFavicon } from '@/lib/favicon'
import { useAutoHideScrollbar } from '@/lib/hooks'
import { sectionFromPath, sectionsOf } from '@/modules/registry'
import { Icon } from '../ui/Icon'
import { TabMark } from '../ui/SubjectBits'
import { ShortcutSheet } from './ShortcutSheet'
import { SubNavContext } from './SubNav'
import { useFocusRequested } from './focus'
import { enterPage } from './motion'
import { BottomTabs, SectionTabs } from './SubjectMenu'
import { SubjectSidebar } from './SubjectSidebar'
import styles from './AppShell.module.css'

/* Adapted from exam-summary-template src/components/layout/AppShell.tsx: same idea (one sidebar that is a
 * sticky column on desktop and a drawer below it, `[` collapses it, auto-hiding scrollbars), now with two
 * navigation levels (DESIGN §2.2): desktop ≥ 1100 sidebar with the current subject expanded; tablet top bar +
 * drawer + section tabs; phone top bar + drawer + bottom tabs. Collapse state goes through the store.
 * Routes with `handle: { focus: true }` (review session, quiz set) hide all chrome. */

export interface RouteHandle {
  /** full-screen task: no sidebar, top bar or bottom tabs */
  focus?: boolean
}

const PAGE_TITLES: Record<string, string> = { '/settings': 'Settings', '/collection': 'Collection' }

function isTyping(t: EventTarget | null) {
  const el = t as HTMLElement | null
  return !!el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))
}

export function AppShell({ children }: { children: ReactNode }) {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const matches = useMatches()
  const focusRequested = useFocusRequested()
  const focus = focusRequested || matches.some((m) => (m.handle as RouteHandle | undefined)?.focus)
  const subject = findSubject(pathname.split('/')[1]) ?? null
  const section = subject ? sectionFromPath(subject, pathname) : undefined

  const [drawer, setDrawer] = useState(false)
  const [collapsed, setCollapsed] = useSidebarCollapsed()
  const [shortcuts, setShortcuts] = useState(false)
  const sidebarRef = useRef<HTMLElement>(null)
  const subnavRef = useRef<HTMLDivElement>(null)
  const [subnavEl, setSubnavEl] = useState<HTMLDivElement | null>(null)
  const [drawerSlot, setDrawerSlot] = useState<HTMLDivElement | null>(null)
  useAutoHideScrollbar(sidebarRef)
  useAutoHideScrollbar(subnavRef)
  useAutoHideScrollbar('document')

  // page switch animation: next / previous section slides in from that side, another subject rises in.
  // Keyed by subject + section, so moving between chapters of one section doesn't animate the whole page.
  const mainRef = useRef<HTMLElement>(null)
  const sectionIndex = subject && section ? sectionsOf(subject).findIndex((s) => s.id === section.id) : -1
  const pageKey = subject ? `${subject.id}/${section?.id ?? ''}` : pathname
  const prevPage = useRef({ key: pageKey, subject: subject?.id, index: sectionIndex })
  useEffect(() => {
    const p = prevPage.current
    prevPage.current = { key: pageKey, subject: subject?.id, index: sectionIndex }
    if (p.key === pageKey || focus) return
    const sameSubject = subject && p.subject === subject.id && p.index >= 0 && sectionIndex >= 0
    enterPage(mainRef.current, sameSubject ? (sectionIndex > p.index ? 1 : -1) : 0)
  }, [pageKey, subject, sectionIndex, focus])

  // tab icon: white cap, or the cap in the current subject's highlighter colour
  const band = subject?.colors.band
  useEffect(() => setFavicon(band), [band])

  // close the drawer on navigation
  useEffect(() => setDrawer(false), [pathname])

  // drawer: Esc closes, page behind doesn't scroll
  useEffect(() => {
    if (!drawer) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setDrawer(false)
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [drawer])

  // keyboard: [ collapse, g h / g s, ?
  const collapsedRef = useRef(collapsed)
  collapsedRef.current = collapsed
  useEffect(() => {
    let g = 0
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || isTyping(e.target)) return
      if (e.key === '[') setCollapsed(!collapsedRef.current)
      else if (e.key === '?') setShortcuts(true)
      else if (e.key === 'g') g = Date.now()
      else if (Date.now() - g < 1200 && (e.key === 'h' || e.key === 's')) {
        g = 0
        if (e.key === 'h') navigate('/')
        else if (subject) navigate(`/${subject.id}`)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [navigate, setCollapsed, subject])

  const slots = { column: subnavEl, drawer: drawerSlot, closeDrawer: () => setDrawer(false) }

  const title = subject ? (section && section.path ? section.title : subject.shortTitle) : (PAGE_TITLES[pathname] ?? 'Study Hub')
  // section tabs / bottom tabs only when there is more than one section to switch between
  const multi = subject ? sectionsOf(subject).length > 1 : false
  const hasBottom = multi

  return (
    <SubNavContext.Provider value={slots}>
    <div
      className={`${styles.shell} ${collapsed ? styles.collapsed : ''} ${hasBottom && !focus ? styles.hasBottom : ''} ${focus ? styles.focusOn : ''}`}
      data-sidebar={collapsed ? 'collapsed' : 'open'}
      style={{ '--bottom-offset': hasBottom && !focus ? 'var(--bottombar-h)' : '0px' } as CSSProperties}
    >
      <aside ref={sidebarRef} className={`${styles.sidebar} ${drawer ? styles.open : ''}`} aria-hidden={undefined}>
        <SubjectSidebar
          current={subject}
          rail={collapsed && !drawer}
          onNavigate={() => setDrawer(false)}
          onCollapse={() => setCollapsed(true)}
          onExpand={() => setCollapsed(false)}
          onShortcuts={() => setShortcuts(true)}
          drawerSlot={setDrawerSlot}
        />
      </aside>
      {/* a module's own menu (Summary: chapters), filled through <SubNav>; hidden while empty */}
      <div
        ref={(el) => {
          subnavRef.current = el
          setSubnavEl(el)
        }}
        className={styles.subnav}
      />
      {drawer && <div className={styles.scrim} onClick={() => setDrawer(false)} aria-hidden />}

      <div className={styles.column}>
        <header className={styles.topbar} data-topbar>
          <button className={styles.iconBtn} onClick={() => setDrawer(true)} aria-label="Open menu" aria-expanded={drawer}>
            <Icon name="menu" />
          </button>
          <span className={styles.topTitle}>
            {subject && <TabMark />}
            {subject && section?.path ? (
              <>
                <span className="muted">{subject.shortTitle} ·</span> {title}
              </>
            ) : (
              title
            )}
          </span>
        </header>
        {subject && multi && (
          <div className={styles.sectionTabs} data-topbar>
            <SectionTabs subject={subject} />
          </div>
        )}
        <main ref={mainRef} className={styles.main} id="main">
          {children}
        </main>
      </div>

      {subject && multi && (
        <div className={styles.bottomTabs}>
          <BottomTabs subject={subject} />
        </div>
      )}
      <ShortcutSheet open={shortcuts} onClose={() => setShortcuts(false)} />
    </div>
    </SubNavContext.Provider>
  )
}
