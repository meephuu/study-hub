import { useState } from 'react'
import { NavLink, useLocation } from 'react-router'
import type { SubjectConfig } from '@/lib/content/subject'
import { sectionFromPath, sectionsOf } from '@/modules/registry'
import { Icon } from '../ui/Icon'
import { Sheet } from '../ui/Sheet'
import styles from './SubjectMenu.module.css'

/** Tablet (768–1099 px): the subject's sections as scrollable tabs under the top bar. */
export function SectionTabs({ subject }: { subject: SubjectConfig }) {
  return (
    <nav className={styles.tabs} aria-label={`${subject.shortTitle} sections`}>
      {sectionsOf(subject).map((s) => (
        <NavLink key={s.id} to={s.to} end={s.path === ''} className={({ isActive }) => (isActive ? styles.tabOn : undefined)}>
          {s.title}
        </NavLink>
      ))}
    </nav>
  )
}

/** Phone (< 768 px): bottom tab bar with the first 4 sections + More (DESIGN §2.2). */
export function BottomTabs({ subject }: { subject: SubjectConfig }) {
  const { pathname } = useLocation()
  const [more, setMore] = useState(false)
  const all = sectionsOf(subject)
  const many = all.length > 5
  const main = many ? all.slice(0, 4) : all
  const rest = many ? all.slice(4) : []
  const current = sectionFromPath(subject, pathname)
  const inRest = current && rest.some((s) => s.id === current.id)

  return (
    <>
      <nav className={styles.bottom} aria-label={`${subject.shortTitle} sections`} style={{ gridTemplateColumns: `repeat(${main.length + (many ? 1 : 0)}, 1fr)` }}>
        {main.map((s) => (
          <NavLink key={s.id} to={s.to} end={s.path === ''} className={({ isActive }) => (isActive ? styles.bOn : undefined)}>
            <Icon name={s.icon} />
            {s.short}
          </NavLink>
        ))}
        {many && (
          <button className={inRest ? styles.bOn : undefined} onClick={() => setMore(true)} aria-haspopup="dialog">
            <Icon name={inRest ? current.icon : 'more'} />
            {inRest ? current.short : 'More'}
          </button>
        )}
      </nav>
      <Sheet open={more} onClose={() => setMore(false)} title={`${subject.shortTitle} · more`}>
        <ul className={styles.moreList}>
          {rest.map((s) => (
            <li key={s.id}>
              <NavLink to={s.to} className={({ isActive }) => (isActive ? styles.moreOn : undefined)} onClick={() => setMore(false)}>
                <Icon name={s.icon} />
                {s.title}
              </NavLink>
            </li>
          ))}
        </ul>
      </Sheet>
    </>
  )
}
