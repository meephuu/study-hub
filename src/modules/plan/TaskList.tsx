import { useState } from 'react'
import { Link } from 'react-router'
import { Icon } from '@/components/ui/Icon'
import type { SubjectConfig } from '@/lib/content/subject'
import { formatShort, type IsoDay } from '@/lib/dates'
import { studyDay } from '../flashcards/srs'
import type { SubjectProgress } from '../stats'
import { deleteTask, moveTasks, nextDays, setMark, setMinutes, taskState, taskTarget, type TaskMark } from './data'
import type { Task } from './generate'
import s from './Plan.module.css'

const KIND: Record<Task['kind'], string> = { chapter: 'Read', quiz: 'Quiz', 'deck-new': 'New cards', link: 'Watch', review: 'Review', custom: 'Practice' }

/** A checklist of one day's tasks. `editable` adds Move / minutes / Delete (Plan page); Home shows it plain. */
export function TaskList({
  subject,
  day,
  tasks,
  progress,
  marks,
  editable = false,
  slippedFrom,
}: {
  subject: SubjectConfig
  day: IsoDay
  tasks: Task[]
  progress: SubjectProgress
  marks: Map<string, TaskMark>
  editable?: boolean
  /** show "from Mon 21 Dec" (slipped list) */
  slippedFrom?: boolean
}) {
  return (
    <ul className={s.tasks}>
      {tasks.map((t) => (
        <TaskRow key={t.id} subject={subject} day={day} t={t} progress={progress} marks={marks} editable={editable} slippedFrom={slippedFrom} />
      ))}
    </ul>
  )
}

function TaskRow({ subject, day, t, progress, marks, editable, slippedFrom }: { subject: SubjectConfig; day: IsoDay; t: Task; progress: SubjectProgress; marks: Map<string, TaskMark>; editable: boolean; slippedFrom?: boolean }) {
  const [open, setOpen] = useState(false)
  const st = taskState(t, day, progress, marks)
  const done = st === 'done'
  const target = taskTarget(subject, t)
  const title = (
    <>
      {t.title}
      {t.part && <span className="muted"> · part {t.part[0]} of {t.part[1]}</span>}
    </>
  )
  const toggle = () => setMark(subject.id, t.id, done ? { done: false } : { done: true, doneAt: new Date().toISOString() })
  return (
    <li className={`${s.task} ${done ? s.taskDone : ''} ${st === 'skipped' ? s.taskSkipped : ''}`}>
      <div className={s.taskRow}>
        <button type="button" className={s.check} role="checkbox" aria-checked={done} aria-label={`${done ? 'Done' : 'Not done'}: ${t.title}`} onClick={toggle}>
          {done && <Icon name="check" size={14} />}
        </button>
        <div className={s.taskMain}>
          {target.to ? (
            <Link to={target.to} className={s.taskTitle}>
              {title}
            </Link>
          ) : target.href ? (
            <a href={target.href} target="_blank" rel="noreferrer" className={s.taskTitle}>
              {title} ↗
            </a>
          ) : (
            <span className={s.taskTitle}>{title}</span>
          )}
          <span className={s.taskMeta}>
            <span className={s.kind}>{KIND[t.kind]}</span>
            {slippedFrom && <span className={s.slipTag}>from {formatShort(day)}</span>}
            {st === 'skipped' && <span>skipped</span>}
          </span>
        </div>
        <span className={`${s.mins} num`}>{t.minutes} min</span>
        {editable && (
          <button type="button" className={s.more} aria-expanded={open} aria-label={`Edit ${t.title}`} onClick={() => setOpen(!open)}>
            <Icon name="more" size={18} />
          </button>
        )}
      </div>
      {editable && open && <TaskEditor subject={subject} day={day} t={t} onClose={() => setOpen(false)} />}
    </li>
  )
}

function TaskEditor({ subject, day, t, onClose }: { subject: SubjectConfig; day: IsoDay; t: Task; onClose: () => void }) {
  const [minutes, setMin] = useState(t.minutes)
  const today = studyDay()
  const days = nextDays(day < today ? today : day, 15).filter((d) => d !== day)
  return (
    <div className={s.editor}>
      <label>
        Move to
        <select
          className={s.select}
          value=""
          onChange={(e) => {
            if (e.target.value) moveTasks(subject.id, [{ day, taskId: t.id }], e.target.value)
            onClose()
          }}
        >
          <option value="">Choose a day…</option>
          {days.map((d) => (
            <option key={d} value={d}>
              {formatShort(d)}
            </option>
          ))}
        </select>
      </label>
      <label>
        Minutes
        <input
          className={s.num}
          type="number"
          min={1}
          max={600}
          value={minutes}
          onChange={(e) => setMin(Number(e.target.value))}
          onBlur={() => minutes > 0 && minutes !== t.minutes && setMinutes(subject.id, day, t.id, minutes)}
        />
      </label>
      <button type="button" className={s.linkBtn} onClick={() => setMark(subject.id, t.id, { skipped: true })}>
        Skip
      </button>
      <button
        type="button"
        className={s.danger}
        onClick={() => {
          deleteTask(subject.id, day, t.id)
          onClose()
        }}
      >
        Delete
      </button>
    </div>
  )
}
