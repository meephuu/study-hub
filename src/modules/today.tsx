/**
 * A subject's "today" (DESIGN §2.3, §5.6): due cards with a Review button, today's plan tasks (checkable in
 * place), slipped tasks with "Move to today", and one progress line. Used by Home and the subject Overview.
 */
import { Link } from 'react-router'
import { ButtonLink } from '@/components/ui/Button'
import type { SubjectConfig } from '@/lib/content/subject'
import { useProgress } from '@/lib/store'
import { sectionsOf } from '@/modules/registry'
import { marksOf, moveTasks, slipped, type PlanRecord } from './plan/data'
import { TaskList } from './plan/TaskList'
import { planNs, type SubjectProgress } from './stats'
import s from './plan/Plan.module.css'

const has = (subject: SubjectConfig, id: string) => sectionsOf(subject).find((x) => x.id === id)

/** "3 of 5 chapters read · 12 of 30 cards learned · 70 % quiz accuracy", only for the modules a subject has. */
export function progressParts(subject: SubjectConfig, p: SubjectProgress): string[] {
  const out: string[] = []
  if (has(subject, 'roadmap') && p.roadmap) out.push(`stage ${Math.min(p.roadmap.current + 1, p.roadmap.stages.length)} of ${p.roadmap.stages.length}`)
  if (has(subject, 'summary') && p.summary.total) out.push(`${p.summary.readCount} of ${p.summary.total} chapters read`)
  if (has(subject, 'flashcards') && p.flash.total) out.push(`${p.flash.learned} of ${p.flash.total} cards learned`)
  if (has(subject, 'quiz') && p.quiz.total) out.push(p.quiz.answered ? `${Math.round((p.quiz.right / p.quiz.answered) * 100)} % quiz accuracy` : `${p.quiz.total} quiz questions`)
  return out
}

export function TodayItems({ subject, p, compact = false }: { subject: SubjectConfig; p: SubjectProgress; compact?: boolean }) {
  const [plan] = useProgress<PlanRecord>(planNs(subject.id), 'plan')
  const flash = has(subject, 'flashcards')
  const planSec = has(subject, 'plan')
  const marks = marksOf(subject.id)
  const tasks = (plan?.days[p.day] ?? []).filter((t) => !(flash && t.kind === 'review'))
  const slips = plan ? slipped(plan, p, marks) : []
  const d = p.flash.due

  return (
    <div className={s.home} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {flash && p.flash.total > 0 && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          {p.flash.dueTotal > 0 ? (
            <span>
              <b className="num">{p.flash.dueTotal}</b> {p.flash.dueTotal === 1 ? 'card' : 'cards'} due{' '}
              <span className="muted small">
                · {d.new} new, {d.learning + d.review} reviews
              </span>
            </span>
          ) : (
            <span className="muted">No cards due{p.flash.forecast[1] ? ` · tomorrow ${p.flash.forecast[1]}` : ''}</span>
          )}
          {p.flash.dueTotal > 0 && (
            <ButtonLink to={`${flash.to}/review`} size="sm">
              Review
            </ButtonLink>
          )}
        </div>
      )}
      {planSec && slips.length > 0 && (
        <div className={s.slipHead} style={{ justifyContent: 'space-between', margin: 0 }}>
          <span>
            <b>{slips.length} slipped</b> <span className="small muted">from earlier days</span>
          </span>
          <button type="button" className={s.linkBtn} onClick={() => moveTasks(subject.id, slips.map((x) => ({ day: x.day, taskId: x.task.id })), p.day)}>
            Move to today
          </button>
        </div>
      )}
      {planSec &&
        (tasks.length ? (
          <TaskList subject={subject} day={p.day} tasks={compact ? tasks.slice(0, 4) : tasks} progress={p} marks={marks} />
        ) : plan ? (
          <span className="small muted">Nothing planned for today.</span>
        ) : (
          <span className="small muted">
            No study plan yet. <Link to={planSec.to}>Build one</Link>
          </span>
        ))}
      {compact && tasks.length > 4 && planSec && (
        <Link to={planSec.to} className="small muted">
          + {tasks.length - 4} more in the plan
        </Link>
      )}
    </div>
  )
}
