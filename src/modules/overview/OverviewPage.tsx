import { usePageTitle } from '@/app/title'
import { useRequiredSubject } from '@/lib/content/SubjectContext'
import { subjectKind } from '@/lib/content/registry'
import { Countdown, SubjectName } from '@/components/ui/SubjectBits'
import styles from './Overview.module.css'

/** Subject overview (DESIGN §5.6). M1: header only; the test format, today and progress panels come in M2 / M6. */
export default function OverviewPage() {
  const s = useRequiredSubject()
  usePageTitle('Overview', s.shortTitle)
  return (
    <div className={styles.subhead}>
      <div>
        <div className={styles.kind}>
          {subjectKind(s)} · content in {s.lang === 'th' ? 'Thai' : 'English'}
        </div>
        <SubjectName as="h1" className={styles.h1}>
          {s.title}
        </SubjectName>
      </div>
      <Countdown subject={s} label="days to go" />
    </div>
  )
}
