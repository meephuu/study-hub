import { Link } from 'react-router'
import { usePageTitle } from '@/app/title'
import { ButtonLink } from '@/components/ui/Button'
import { Countdown, SubjectName } from '@/components/ui/SubjectBits'
import { indexOf } from '@/lib/content/contentIndex'
import { subjectKind } from '@/lib/content/registry'
import { useRequiredSubject } from '@/lib/content/SubjectContext'
import type { SubjectConfig } from '@/lib/content/subject'
import { sectionsOf } from '@/modules/registry'
import { useSubjectProgress, type SubjectProgress } from '../stats'
import { TodayItems } from '../today'
import styles from './Overview.module.css'

/** Subject overview (DESIGN §5.6): goal + countdown, today, progress per module, the current roadmap stage, Continue. */
export default function OverviewPage() {
  const s = useRequiredSubject()
  usePageTitle('Overview', s.shortTitle)
  const p = useSubjectProgress(s)
  const next = continueTarget(s, p)
  return (
    <>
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
      <div className={styles.grid}>
        <div>
          <section className={styles.panel}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 12 }}>
              <h2 style={{ margin: 0 }}>Today</h2>
              {next && (
                <ButtonLink to={next.to} size="sm">
                  {next.label}
                </ButtonLink>
              )}
            </div>
            <TodayItems subject={s} p={p} />
          </section>
          <Progress subject={s} p={p} />
        </div>
        <div>
          <Goal subject={s} p={p} />
        </div>
      </div>
    </>
  )
}

function continueTarget(s: SubjectConfig, p: SubjectProgress): { to: string; label: string } | undefined {
  const sec = (id: string) => sectionsOf(s).find((x) => x.id === id)
  const summary = sec('summary')
  const last = p.summary.last && indexOf(s.id).chapters.find((c) => c.id === p.summary.last)
  if (summary && last && !p.summary.read.has(last.id)) return { to: `${summary.to}/${last.id}`, label: 'Continue reading' }
  // due cards already have their own Review button in the Today block
  const plan = sec('plan')
  if (plan) return { to: plan.to, label: 'Open the plan' }
  if (summary) return { to: summary.to, label: 'Start reading' }
  return undefined
}

function Progress({ subject, p }: { subject: SubjectConfig; p: SubjectProgress }) {
  const rows: { label: string; value: string; to: string }[] = []
  for (const sec of sectionsOf(subject)) {
    if (sec.id === 'summary' && p.summary.total) rows.push({ label: sec.title, value: `${p.summary.readCount} of ${p.summary.total} chapters read`, to: sec.to })
    if (sec.id === 'flashcards' && p.flash.total) rows.push({ label: sec.title, value: `${p.flash.learned} of ${p.flash.total} cards learned`, to: sec.to })
    if (sec.id === 'quiz' && p.quiz.total)
      rows.push({
        label: sec.title,
        value: p.quiz.answered ? `${p.quiz.answered} of ${p.quiz.total} answered · ${Math.round((p.quiz.right / p.quiz.answered) * 100)} % right` : `${p.quiz.total} questions, none answered yet`,
        to: sec.to,
      })
    if (sec.id === 'roadmap' && p.roadmap) rows.push({ label: sec.title, value: `${Math.round(p.roadmap.doneHours * 10) / 10} of ${Math.round(p.roadmap.hours * 10) / 10} h done`, to: sec.to })
  }
  if (!rows.length) return null
  return (
    <section className={styles.panel}>
      <h2>Progress</h2>
      <ul className={styles.list}>
        {rows.map((r) => (
          <li key={r.label}>
            <Link to={r.to}>{r.label}</Link>
            <span className="muted num">{r.value}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Goal({ subject, p }: { subject: SubjectConfig; p: SubjectProgress }) {
  const rm = p.roadmap
  const roadmap = sectionsOf(subject).find((x) => x.id === 'roadmap')
  const stage = rm && rm.current < rm.stages.length ? rm.stages[rm.current] : undefined
  return (
    <section className={styles.panel}>
      <h2>{subject.type === 'course' ? (subject.examLabel ?? 'Exam') : 'Goal'}</h2>
      <p className={styles.note} style={{ color: 'var(--text)' }}>
        {subject.goal?.label ?? (subject.type === 'course' ? 'Pass the exam' : 'No goal set')}
      </p>
      {rm && (
        <>
          <p className={styles.source} style={{ marginTop: 14 }}>
            {stage ? `Now on stage ${rm.current + 1} of ${rm.stages.length}` : 'Every roadmap stage is done.'}
          </p>
          {stage && (
            <p className={styles.note} style={{ color: 'var(--text)', marginTop: 4 }}>
              {roadmap ? <Link to={roadmap.to}>{stage.title}</Link> : stage.title}
              {stage.goal && <span className="muted"> · {stage.goal}</span>}
            </p>
          )}
        </>
      )}
    </section>
  )
}
