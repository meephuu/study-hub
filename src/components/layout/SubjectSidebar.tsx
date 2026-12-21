import { Link, NavLink, useLocation } from 'react-router'
import { app } from '@/app/app.config'
import { useThemeMode } from '@/app/ui'
import { daysLeft, rankedSubjects } from '@/lib/content/registry'
import type { SubjectConfig } from '@/lib/content/subject'
import { sectionFromPath, sectionsOf } from '@/modules/registry'
import { Icon } from '../ui/Icon'
import { TabMark } from '../ui/SubjectBits'
import styles from './SubjectSidebar.module.css'

interface Props {
  current: SubjectConfig | null
  onNavigate?: () => void
  onCollapse?: () => void
  onShortcuts?: () => void
  /** where a module's own menu goes in the drawer (under the current section, below 1100 px) */
  drawerSlot?: (el: HTMLDivElement | null) => void
}

/** Home + subjects ranked by deadline; the current subject expands in place with its sections (DESIGN §2.2). */
export function SubjectSidebar({ current, onNavigate, onCollapse, onShortcuts, drawerSlot }: Props) {
  const { pathname } = useLocation()
  const [mode, setMode] = useThemeMode()
  const dark = mode === 'dark' || (mode === 'auto' && document.documentElement.dataset.theme === 'dark')
  const subjects = rankedSubjects()
  const currentSection = current ? sectionFromPath(current, pathname) : undefined

  return (
    <nav className={styles.side} aria-label={`${app.name} navigation`}>
      <div className={styles.brandRow}>
        <Link to="/" className={styles.brand} onClick={onNavigate}>
          {app.name}
        </Link>
        {onCollapse && (
          <button className={styles.collapse} onClick={onCollapse} aria-label="Collapse sidebar" title="Collapse sidebar ( [ )">
            <Icon name="left" size={18} />
          </button>
        )}
      </div>

      <ul className={styles.nav}>
        <li>
          <NavLink to="/" end className={({ isActive }) => (isActive ? styles.on : undefined)} onClick={onNavigate}>
            <Icon name="home" />
            Home
          </NavLink>
        </li>
      </ul>

      <div>
        <div className={styles.label}>Subjects</div>
        <ul className={styles.nav}>
          {subjects.map((s) => {
            const open = current?.id === s.id
            const d = daysLeft(s)
            return (
              <li key={s.id} data-subject={s.id}>
                <Link to={`/${s.id}`} className={open ? styles.on : undefined} onClick={onNavigate} aria-current={open && pathname === `/${s.id}` ? 'page' : undefined}>
                  <TabMark />
                  <span className={styles.subjectName}>{s.shortTitle}</span>
                  {d !== undefined && d >= 0 && <span className={`${styles.days} num`}>{d}d</span>}
                </Link>
                {open && (
                  <ul className={styles.sub}>
                    {sectionsOf(s).map((sec) => (
                      <li key={sec.id}>
                        <NavLink
                          to={sec.to}
                          end={sec.path === ''}
                          className={({ isActive }) => (isActive ? styles.subOn : undefined)}
                          onClick={onNavigate}
                        >
                          {sec.title}
                        </NavLink>
                        {drawerSlot && currentSection?.id === sec.id && <div ref={drawerSlot} className={styles.drawerSlot} />}
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            )
          })}
        </ul>
        {subjects.length === 0 && <p className={styles.empty}>No subjects yet. See docs/ADD-SUBJECT.md.</p>}
      </div>

      <ul className={`${styles.nav} ${styles.foot}`}>
        <li>
          <button onClick={() => setMode(dark ? 'light' : 'dark')} aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}>
            <Icon name={dark ? 'sun' : 'moon'} />
            {dark ? 'Light mode' : 'Dark mode'}
          </button>
        </li>
        <li>
          <NavLink to="/collection" className={({ isActive }) => (isActive ? styles.on : undefined)} onClick={onNavigate}>
            <Icon name="grid" />
            Collection
          </NavLink>
        </li>
        <li>
          <NavLink to="/settings" className={({ isActive }) => (isActive ? styles.on : undefined)} onClick={onNavigate}>
            <Icon name="gear" />
            Settings &amp; backup
          </NavLink>
        </li>
        {onShortcuts && (
          <li className={styles.desktopOnly}>
            <button onClick={onShortcuts}>
              <Icon name="keyboard" />
              Shortcuts <kbd className={styles.kbd}>?</kbd>
            </button>
          </li>
        )}
      </ul>
    </nav>
  )
}
