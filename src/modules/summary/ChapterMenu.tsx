import type { CSSProperties } from 'react'
import { Link, NavLink } from 'react-router'
import type { SubNavPlace } from '@/components/layout/SubNav'
import { TableOfContents } from '@/components/layout/TableOfContents'
import { useRequiredSubject } from '@/lib/content/SubjectContext'
import { useProgressList } from '@/lib/store'
import type { Section } from '@/modules/registry'
import { chapterInk } from '@/styles/themes'
import { chaptersOf, isOpenable, KEYS, summaryNs, type Chapter } from './chapters'
import { useOutline } from './outline'
import styles from './ChapterMenu.module.css'

/* The template's ChapterMenu + TableOfContents in one column (exam-summary-template AppShell sidebar):
 * lessons, then extras; the open chapter expands to its sections. Desktop: a column next to the main
 * sidebar; below 1100 px: inside the drawer under the Summary section (see components/layout/SubNav). */

interface Props {
  section: Section
  currentId?: string
  place: SubNavPlace
  onPick?: () => void
}

export function ChapterMenu({ section, currentId, place, onPick }: Props) {
  const subject = useRequiredSubject()
  const outline = useOutline()
  const records = useProgressList<unknown>(summaryNs(subject.id), 'read:')
  const read = new Set(records.map(([k]) => k))
  const chapters = chaptersOf(subject)
  const lessons = chapters.filter((c) => c.group === 'lesson')
  const extras = chapters.filter((c) => c.group === 'extra')
  const ready = chapters.filter((c) => c.status === 'ready')
  const readCount = ready.filter((c) => read.has(KEYS.read(c.id))).length

  const list = (items: Chapter[]) => (
    <ul className={styles.list}>
      {items.map((c) => {
        const active = c.id === currentId
        const isRead = read.has(KEYS.read(c.id))
        const badge = (
          <span className={styles.no} style={c.accent ? ({ '--c': chapterInk(c.accent) } as CSSProperties) : undefined} aria-hidden>
            {c.no}
          </span>
        )
        if (!isOpenable(c)) {
          return (
            <li key={c.id}>
              <span className={`${styles.item} ${styles.soon}`}>
                {badge}
                <span className={styles.name}>{c.subtitle}</span>
                <span className={styles.tag}>Soon</span>
              </span>
            </li>
          )
        }
        const sections = active && outline?.chapterId === c.id ? outline : null
        return (
          <li key={c.id}>
            <Link
              to={`${section.to}/${c.id}`}
              className={`${styles.item} ${active ? styles.on : ''}`}
              aria-current={active ? 'page' : undefined}
              onClick={onPick}
            >
              {badge}
              <span className={styles.name}>{c.subtitle}</span>
              {c.status === 'draft' ? (
                <span className={styles.tag}>Draft</span>
              ) : (
                isRead && (
                  <span className={styles.check} aria-label="read" title="Read">
                    <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden>
                      <path d="M3 8.5l3.2 3L13 4.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </span>
                )
              )}
            </Link>
            {sections && sections.headings.length > 0 && (
              <div className={styles.sections}>
                <TableOfContents headings={sections.headings} numbered={sections.numbered} onPick={onPick} />
              </div>
            )}
          </li>
        )
      })}
    </ul>
  )

  return (
    <div className={`${styles.menu} ${place === 'drawer' ? styles.inDrawer : ''}`}>
      {place === 'column' && (
        <NavLink to={section.to} end className={({ isActive }) => `${styles.all} ${isActive ? styles.allOn : ''}`}>
          <span className={styles.allTitle}>{section.title}</span>
          <span className={`${styles.allMeta} num`}>
            {readCount} of {ready.length} read
          </span>
        </NavLink>
      )}
      {lessons.length > 0 && (
        <>
          <div className={styles.heading}>{subject.summary?.lessonsHeading ?? 'Chapters'}</div>
          {list(lessons)}
        </>
      )}
      {extras.length > 0 && (
        <>
          <div className={styles.heading}>{subject.summary?.extrasHeading ?? 'Extra'}</div>
          {list(extras)}
        </>
      )}
    </div>
  )
}
