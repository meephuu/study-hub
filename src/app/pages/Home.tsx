import { Link } from 'react-router'
import { rankedSubjects, subjectKind } from '@/lib/content/registry'
import type { SubjectConfig } from '@/lib/content/subject'
import { formatLong, today } from '@/lib/dates'
import { ButtonLink } from '@/components/ui/Button'
import { Countdown, EmptyState, IndexTab, SubjectName } from '@/components/ui/SubjectBits'
import { usePageTitle } from '../title'
import styles from './Home.module.css'

/** Home: every subject at a glance, nearest deadline first (DESIGN §2.3). Due cards and plan items arrive in M5/M6. */
export function Home() {
  usePageTitle('Home')
  const subjects = rankedSubjects().filter((s) => !s.archived)
  const archived = rankedSubjects().filter((s) => s.archived)
  const n = subjects.length

  return (
    <>
      <div className={styles.pagehead}>
        <div>
          <h1>{formatLong(today())}</h1>
          <p>{n === 0 ? 'No subjects yet' : `${n} ${n === 1 ? 'subject' : 'subjects'}`}</p>
        </div>
      </div>
      {n === 0 ? (
        <EmptyState>Add a subject folder under src/subjects (see docs/ADD-SUBJECT.md) and it appears here.</EmptyState>
      ) : (
        <div className={styles.cards}>
          {subjects.map((s) => (
            <SubjectCard key={s.id} subject={s} />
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

export function SubjectCard({ subject: s }: { subject: SubjectConfig }) {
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
        <span className="muted">Flashcards and today's plan appear here soon.</span>
        <ButtonLink to={`/${s.id}`} size="sm" variant="ghost">
          Open
        </ButtonLink>
      </div>
    </article>
  )
}
