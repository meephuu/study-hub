import type { CSSProperties } from 'react'
import { Link } from 'react-router'
import { indexOf } from '@/lib/content/contentIndex'
import { rankedSubjects, subjectKind } from '@/lib/content/registry'
import type { SubjectConfig } from '@/lib/content/subject'
import { formatLong, today } from '@/lib/dates'
import { Countdown, EmptyState, IndexTab, SubjectName } from '@/components/ui/SubjectBits'
import { markLinkOpened } from '@/modules/linkStats'
import { sectionsOf } from '@/modules/registry'
import { progressParts, TodayItems } from '@/modules/today'
import { useSubjectsProgress, type SubjectProgress } from '@/modules/stats'
import { usePageTitle } from '../title'
import styles from './Home.module.css'

/** Home: every subject at a glance, nearest deadline first (DESIGN §2.3): due cards, today's plan, progress. */
export function Home() {
  usePageTitle('Home')
  const subjects = rankedSubjects().filter((s) => !s.archived)
  const archived = rankedSubjects().filter((s) => s.archived)
  const n = subjects.length
  const progress = useSubjectsProgress(subjects)
  const due = subjects.map((s) => progress.get(s.id)!.flash.dueTotal)
  const totalDue = due.reduce((a, b) => a + b, 0)
  const withDue = due.filter((d) => d > 0).length
  const tomorrow = subjects.reduce((a, s) => a + (progress.get(s.id)!.flash.forecast[1] ?? 0), 0)
  const summary =
    n === 0
      ? 'No subjects yet'
      : totalDue > 0
        ? `${totalDue} ${totalDue === 1 ? 'card' : 'cards'} due across ${withDue} ${withDue === 1 ? 'subject' : 'subjects'}`
        : `All caught up${tomorrow ? ` · next due tomorrow, ${tomorrow} cards` : ''}`

  return (
    <>
      <div className={styles.pagehead}>
        <div>
          <h1>{formatLong(today())}</h1>
          <p>{summary}</p>
        </div>
      </div>
      {n === 0 ? (
        <EmptyState>Add a subject folder under src/subjects (see docs/ADD-SUBJECT.md) and it appears here.</EmptyState>
      ) : (
        <div className={styles.cards}>
          {subjects.map((s) => (
            <SubjectCard key={s.id} subject={s} progress={progress.get(s.id)!} />
          ))}
        </div>
      )}
      {archived.length > 0 && (
        <details className={styles.archived}>
          <summary>Archived ({archived.length})</summary>
          <ul>
            {archived.map((s) => (
              <li key={s.id}>
                <Link to={`/${s.id}`}>{s.title}</Link>
              </li>
            ))}
          </ul>
        </details>
      )}
    </>
  )
}

export function SubjectCard({ subject: s, progress }: { subject: SubjectConfig; progress: SubjectProgress }) {
  const parts = progressParts(s, progress)
  const sites = indexOf(s.id).links.filter((l) => l.kind === 'site')
  return (
    <article className={styles.card} data-subject={s.id}>
      <IndexTab />
      <div className={styles.top}>
        <div className={styles.titles}>
          <div className={styles.kind}>{subjectKind(s)}</div>
          <Link to={`/${s.id}`} className={styles.nameLink}>
            <SubjectName className={styles.name}>{s.title}</SubjectName>
          </Link>
        </div>
        <Countdown subject={s} />
      </div>
      <div className={styles.due}>
        {sites.length > 0 && !sectionsOf(s).some((x) => x.id === 'flashcards' || x.id === 'plan') ? (
          // a subject that is a set of sites (Y3T1 Final): the sites themselves, one tap away
          <ul className={styles.sites}>
            {sites.map((l) => (
              <li key={l.id} style={{ '--tab': l.color ?? 'var(--hl)' } as CSSProperties}>
                <a href={l.url} target="_blank" rel="noopener noreferrer" onClick={() => markLinkOpened(s.id, l.id)}>
                  <span className={styles.siteDot} aria-hidden />
                  {l.title}
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <TodayItems subject={s} p={progress} compact />
        )}
      </div>
      {parts.length > 0 && <div className={styles.progress}>{parts.join(' · ')}</div>}
    </article>
  )
}
