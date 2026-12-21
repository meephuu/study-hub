import type { ReactNode } from 'react'
import { daysLeft, deadlineOf } from '@/lib/content/registry'
import type { SubjectConfig } from '@/lib/content/subject'
import { formatShort } from '@/lib/dates'
import styles from './SubjectBits.module.css'

/** The subject's highlighter tab on a card's top edge (Home cards, review card). Colour from [data-subject]. */
export function IndexTab({ center = false }: { center?: boolean }) {
  return <span className={`${styles.idx} ${center ? styles.center : ''}`} aria-hidden />
}

/** Small tab-colour mark used in the sidebar and the top bar. */
export function TabMark() {
  return <span className={styles.tabmark} aria-hidden />
}

/** The subject name set in its colour (bold, no highlight). */
export function SubjectName({ children, as: Tag = 'span', className = '' }: { children: ReactNode; as?: 'span' | 'h1' | 'h2'; className?: string }) {
  return <Tag className={`${styles.name} ${className}`}>{children}</Tag>
}

/** The highlighter band, for prose only. */
export function Mark({ children }: { children: ReactNode }) {
  return <mark className={styles.mark}>{children}</mark>
}

/** Days left + date, or the goal when the subject has no date. Paragraph size (Phu 2026-12-21: the big numeral was too loud). */
export function Countdown({ subject, label = 'days', align = 'right' }: { subject: SubjectConfig; label?: string; align?: 'right' | 'left' }) {
  const d = daysLeft(subject)
  const date = deadlineOf(subject)
  if (d === undefined || !date) {
    return (
      <div className={`${styles.cd} ${styles[align]}`}>
        <span className={styles.cdGoal}>{subject.goal?.label ?? 'No date set'}</span>
        <span className={styles.cdSub}>no target date</span>
      </div>
    )
  }
  if (d < 0) {
    return (
      <div className={`${styles.cd} ${styles[align]}`}>
        <span className={styles.cdGoal}>Passed</span>
        <span className={styles.cdSub}>{formatShort(date)}</span>
      </div>
    )
  }
  return (
    <div className={`${styles.cd} ${styles[align]}`}>
      <span className={styles.cdGoal}>
        <b className="num">{d}</b> {d === 1 ? 'day' : label}
      </span>
      <span className={styles.cdSub}>{formatShort(date)}</span>
    </div>
  )
}

/** One sentence + one action, for every empty list. */
export function EmptyState({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className={styles.empty}>
      <p>{children}</p>
      {action}
    </div>
  )
}

/** A labelled bar for stage or deck progress (no rings). */
export function ProgressMeter({ label, value, max, right }: { label: ReactNode; value: number; max: number; right?: ReactNode }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0
  return (
    <div className={styles.meter}>
      <span>{label}</span>
      <span className={styles.bar} role="progressbar" aria-valuemin={0} aria-valuemax={max} aria-valuenow={value}>
        <i style={{ width: `${pct}%` }} />
      </span>
      {right !== undefined && <span className="num">{right}</span>}
    </div>
  )
}
