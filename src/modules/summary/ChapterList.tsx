import type { CSSProperties } from 'react'
import { Link } from 'react-router'
import { usePageTitle } from '@/app/title'
import { SoonBadge } from '@/components/layout/ComingSoon'
import { ButtonLink } from '@/components/ui/Button'
import { EmptyState, ProgressMeter } from '@/components/ui/SubjectBits'
import { useRequiredSubject } from '@/lib/content/SubjectContext'
import { useProgressList } from '@/lib/store'
import type { Section } from '@/modules/registry'
import { chapterInk } from '@/styles/themes'
import { chapterLabel, chaptersOf, isOpenable, KEYS, summaryNs, type Chapter, type ReadMark } from './chapters'
import styles from './ChapterList.module.css'

/* Adapted from exam-summary-template src/components/layout/ChapterMenu.tsx: lessons, then extra pages,
 * drafts shown as "Coming soon"; now a full page with read state and "Continue reading". */

/** `/:subject/summary` – the chapter list (DESIGN §2.1, §5.1). */
export function ChapterList({ section }: { section: Section }) {
  const subject = useRequiredSubject()
  usePageTitle(section.title, subject.shortTitle)
  const records = useProgressList<unknown>(summaryNs(subject.id))
  const saved = new Map(records)
  const readOf = (c: Chapter) => saved.get(KEYS.read(c.id)) as ReadMark | undefined

  const chapters = chaptersOf(subject)
  const lessons = chapters.filter((c) => c.group === 'lesson')
  const extras = chapters.filter((c) => c.group === 'extra')
  const ready = chapters.filter((c) => c.status === 'ready')
  const readCount = ready.filter((c) => readOf(c)).length

  const lastId = saved.get(KEYS.last) as string | undefined
  const last = chapters.find((c) => c.id === lastId && isOpenable(c))
  const firstUnread = chapters.find((c) => isOpenable(c) && !readOf(c))
  const resume = last && !readOf(last) ? { c: last, verb: 'Continue reading' } : firstUnread ? { c: firstUnread, verb: readCount ? 'Next to read' : 'Start reading' } : undefined

  const row = (c: Chapter) => {
    const open = isOpenable(c)
    const r = readOf(c)
    const body = (
      <>
        <span className={styles.no} style={c.accent ? ({ '--c': chapterInk(c.accent) } as CSSProperties) : undefined}>
          {c.no}
        </span>
        <span className={styles.text}>
          <span className={styles.title}>{c.title}</span>
          {c.blurb && <span className={styles.blurb}>{c.blurb}</span>}
        </span>
        <span className={styles.meta}>
          {c.status === 'draft' ? open ? <span className={styles.draft}>Draft</span> : <SoonBadge /> : r ? <span className={styles.read}>Read</span> : <span className="num">{c.minutes} min</span>}
        </span>
      </>
    )
    return (
      <li key={c.id}>
        {open ? (
          <Link to={`${section.to}/${c.id}`} className={styles.item} aria-label={`${chapterLabel(c)}: ${c.title}${r ? ' (read)' : ''}`}>
            {body}
          </Link>
        ) : (
          <div className={`${styles.item} ${styles.soon}`}>{body}</div>
        )}
      </li>
    )
  }

  return (
    <div className={styles.page}>
      <div className={styles.kind}>{subject.shortTitle}</div>
      <h1 className={styles.h1}>{section.title}</h1>

      {chapters.length === 0 ? (
        <EmptyState>No chapters yet. They appear here once a chapter file is added to this subject.</EmptyState>
      ) : (
        <>
          <div className={styles.top}>
            <div className={styles.meter}>
              <ProgressMeter label={`${readCount} of ${ready.length} read`} value={readCount} max={ready.length} />
            </div>
            {resume && (
              <ButtonLink to={`${section.to}/${resume.c.id}`} size="sm">
                {resume.verb}: {resume.c.subtitle}
              </ButtonLink>
            )}
          </div>

          {lessons.length > 0 && (
            <section className={styles.group}>
              <h2 className={styles.groupHead}>{subject.summary?.lessonsHeading ?? 'Chapters'}</h2>
              <ul className={styles.list}>{lessons.map(row)}</ul>
            </section>
          )}
          {extras.length > 0 && (
            <section className={styles.group}>
              <h2 className={styles.groupHead}>{subject.summary?.extrasHeading ?? 'Extra'}</h2>
              <ul className={styles.list}>{extras.map(row)}</ul>
            </section>
          )}
        </>
      )}
    </div>
  )
}
