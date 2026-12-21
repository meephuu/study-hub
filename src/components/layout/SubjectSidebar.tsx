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
  /** desktop only: the thin icon rail instead of the full sidebar (`[` or the ‹ › button) */
  rail?: boolean
  onNavigate?: () => void
  onCollapse?: () => void
  onExpand?: () => void
  onShortcuts?: () => void
  /** where a module's own menu goes in the drawer (under the current section, below 1100 px) */
  drawerSlot?: (el: HTMLDivElement | null) => void
}

/** First letter of the short title, for the subject chip in the rail. */
const initial = (s: SubjectConfig) => s.shortTitle.trim().charAt(0).toUpperCase()

/**
 * Home + subjects ranked by deadline; the current subject expands in place with its sections (DESIGN §2.2).
 * Collapsed on desktop it becomes a thin rail: the same links as icons (subjects as letter chips in their
 * colour), names as tooltips. Below 1100 px the rail class does nothing (the drawer is always full).
 */
export function SubjectSidebar({ current, rail = false, onNavigate, onCollapse, onExpand, onShortcuts, drawerSlot }: Props) {
  const { pathname } = useLocation()
  const [mode, setMode] = useThemeMode()
  const dark = mode === 'dark' || (mode === 'auto' && document.documentElement.dataset.theme === 'dark')
  const subjects = rankedSubjects()
  const currentSection = current ? sectionFromPath(current, pathname) : undefined
  const tip = (label: string) => (rail ? { title: label, 'aria-label': label } : {})

  return (
    <nav className={`${styles.side} ${rail ? styles.rail : ''}`} aria-label={`${app.name} navigation`}>
      <div className={styles.brandRow}>
        <Link to="/" className={styles.brand} onClick={onNavigate}>
          {app.name}
        </Link>
        {rail && onExpand ? (
          <button className={styles.collapse} onClick={onExpand} aria-label="Expand sidebar" title="Expand sidebar ( [ )">
            <Icon name="right" size={18} />
          </button>
        ) : (
          onCollapse && (
            <button className={styles.collapse} onClick={onCollapse} aria-label="Collapse sidebar" title="Collapse sidebar ( [ )">
              <Icon name="left" size={18} />
            </button>
          )
        )}
      </div>

      <ul className={styles.nav}>
        <li>
          <NavLink to="/" end className={({ isActive }) => (isActive ? styles.on : undefined)} onClick={onNavigate} {...tip('Home')}>
            <Icon name="home" />
            <span className={styles.text}>Home</span>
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
                <Link
                  to={`/${s.id}`}
                  className={open ? styles.on : undefined}
                  onClick={onNavigate}
                  aria-current={open && pathname === `/${s.id}` ? 'page' : undefined}
                  {...tip(d !== undefined && d >= 0 ? `${s.shortTitle} · ${d} days` : s.shortTitle)}
                >
                  <span className={styles.markWide}>
                    <TabMark />
                  </span>
                  <span className={styles.chip} aria-hidden>
                    {initial(s)}
                  </span>
                  <span className={`${styles.subjectName} ${styles.text}`}>{s.shortTitle}</span>
                  {d !== undefined && d >= 0 && <span className={`${styles.days} ${styles.text} num`}>{d}d</span>}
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
                          {...tip(sec.title)}
                        >
                          <span className={styles.secIcon}>
                            <Icon name={sec.icon} size={18} />
                          </span>
                          <span className={styles.text}>{sec.title}</span>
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
          <button onClick={() => setMode(dark ? 'light' : 'dark')} aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'} title={rail ? (dark ? 'Light mode' : 'Dark mode') : undefined}>
            <Icon name={dark ? 'sun' : 'moon'} />
            <span className={styles.text}>{dark ? 'Light mode' : 'Dark mode'}</span>
          </button>
        </li>
        <li>
          <NavLink to="/collection" className={({ isActive }) => (isActive ? styles.on : undefined)} onClick={onNavigate} {...tip('Collection')}>
            <Icon name="grid" />
            <span className={styles.text}>Collection</span>
          </NavLink>
        </li>
        <li>
          <NavLink to="/settings" className={({ isActive }) => (isActive ? styles.on : undefined)} onClick={onNavigate} {...tip('Settings & backup')}>
            <Icon name="gear" />
            <span className={styles.text}>Settings &amp; backup</span>
          </NavLink>
        </li>
        {onShortcuts && (
          <li className={styles.desktopOnly}>
            <button onClick={onShortcuts} aria-label="Keyboard shortcuts" title={rail ? 'Shortcuts ( ? )' : undefined}>
              <Icon name="keyboard" />
              <span className={styles.text}>
                Shortcuts <kbd className={styles.kbd}>?</kbd>
              </span>
            </button>
          </li>
        )}
      </ul>
    </nav>
  )
}
