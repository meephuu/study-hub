import { useState } from 'react'
import { usePageTitle } from '@/app/title'
import { indexOf } from '@/lib/content/contentIndex'
import { useRequiredSubject } from '@/lib/content/SubjectContext'
import type { SubjectConfig } from '@/lib/content/subject'
import { daysBetween, formatShort, weekday, type IsoDay, type Weekday } from '@/lib/dates'
import { useProgress } from '@/lib/store'
import { sectionsOf } from '@/modules/registry'
import { roadmapKey } from '../roadmap/completion'
import { planNs, useSubjectProgress, type SubjectProgress } from '../stats'
import { addCustom, buildPlan, defaultSettings, marksOf, moveTasks, nextDays, setMark, slipped, taskState, type PlanRecord, type PlanSettings } from './data'
import { TaskList } from './TaskList'
import q from '../quiz/Quiz.module.css'
import s from './Plan.module.css'

const WEEK: Weekday[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']
const WD_LABEL: Record<Weekday, string> = { mon: 'Mon', tue: 'Tue', wed: 'Wed', thu: 'Thu', fri: 'Fri', sat: 'Sat', sun: 'Sun' }

/** `/:subject/plan` – Today, slipped tasks, the next 14 days, settings and rebuild (DESIGN §5.5). */
export default function PlanPage() {
  const subject = useRequiredSubject()
  const section = sectionsOf(subject).find((x) => x.id === 'plan')!
  usePageTitle(section.title, subject.shortTitle)
  const p = useSubjectProgress(subject)
  const [plan] = useProgress<PlanRecord>(planNs(subject.id), 'plan')

  return (
    <div className={q.page} style={{ maxWidth: 1040 }}>
      <div className={q.kind}>{subject.shortTitle}</div>
      <h1 className={q.h1}>{section.title}</h1>
      {plan ? <PlanView subject={subject} p={p} plan={plan} /> : <NoPlan subject={subject} p={p} />}
    </div>
  )
}

function NoPlan({ subject, p }: { subject: SubjectConfig; p: SubjectProgress }) {
  const st = subject.study
  return (
    <div className={s.fit} style={{ marginTop: 20, flexDirection: 'column', alignItems: 'flex-start' }}>
      <p style={{ margin: 0 }}>
        The plan lays the {p.roadmap ? 'roadmap' : 'chapters and new cards'} out day by day: {st.minutesPerDay} min on {st.days.map((d) => WD_LABEL[d]).join(', ')}, with time kept for
        flashcard reviews. You can change the minutes and days after it is built.
      </p>
      <button type="button" className={q.primary} onClick={() => buildPlan(subject, p, defaultSettings(subject), false)}>
        Build my plan
      </button>
    </div>
  )
}

function PlanView({ subject, p, plan }: { subject: SubjectConfig; p: SubjectProgress; plan: PlanRecord }) {
  const marks = marksOf(subject.id)
  const today = p.day
  const slips = slipped(plan, p, marks)
  const todayTasks = plan.days[today] ?? []
  const changed = plan.roadmapKey !== roadmapKey(indexOf(subject.id).roadmap)
  const upcoming = nextDays(today, 15).slice(1)
  const rebuild = (keep: boolean, settings = plan.settings) => buildPlan(subject, p, settings, keep)

  return (
    <>
      <FitLine plan={plan} onSettings={(st) => rebuild(true, st)} />
      {changed && (
        <div className={s.banner}>
          The roadmap changed since this plan was built.
          <button type="button" className={q.ghost} onClick={() => rebuild(true)}>
            Rebuild plan
          </button>
        </div>
      )}

      {slips.length > 0 && (
        <section className={s.slipBox} aria-label="Slipped tasks">
          <div className={s.slipHead}>
            <b>Slipped ({slips.length})</b>
            <span className="small muted">Unfinished tasks from earlier days. Nothing moves until you choose.</span>
          </div>
          {slips.map(({ day, task }) => (
            <TaskList key={task.id} subject={subject} day={day} tasks={[task]} progress={p} marks={marks} slippedFrom />
          ))}
          <div className={q.tools} style={{ marginTop: 10 }}>
            <button type="button" className={q.primary} onClick={() => moveTasks(subject.id, slips.map((x) => ({ day: x.day, taskId: x.task.id })), today)}>
              Move all to today
            </button>
            <button
              type="button"
              className={q.ghost}
              onClick={() => {
                for (const x of slips) setMark(subject.id, x.task.id, { skipped: true })
                rebuild(true)
              }}
            >
              Spread over next days
            </button>
            <button type="button" className={q.ghost} onClick={() => slips.forEach((x) => setMark(subject.id, x.task.id, { skipped: true }))}>
              Skip
            </button>
          </div>
        </section>
      )}

      <div className={s.cols}>
        <section>
          <h2 className={q.h2}>Today · {formatShort(today)}</h2>
          {todayTasks.length ? (
            <TaskList subject={subject} day={today} tasks={todayTasks} progress={p} marks={marks} editable />
          ) : (
            <p className={q.empty}>{plan.settings.days.includes(weekday(today)) ? 'Nothing planned for today.' : 'Not a study day. Rest, or add a task.'}</p>
          )}
          <AddTask subjectId={subject.id} day={today} />
          <DayTotals tasks={todayTasks} done={todayTasks.filter((t) => taskState(t, today, p, marks) === 'done').length} />
        </section>
        <section>
          <h2 className={q.h2}>This week</h2>
          <div className={s.week}>
            {nextDays(today, 7).map((d) => {
              const mins = (plan.days[d] ?? []).reduce((a, t) => a + t.minutes, 0)
              const off = !plan.settings.days.includes(weekday(d))
              return (
                <div key={d} className={`${s.wd} ${d === today ? s.wdToday : ''} ${off ? s.wdOff : ''}`} title={formatShort(d)}>
                  <b className="num">{mins || '–'}</b>
                  {WD_LABEL[weekday(d)]}
                </div>
              )
            })}
          </div>
          <h2 className={q.h2}>Next 14 days</h2>
          <ol className={s.days}>
            {upcoming.map((d) => {
              const ts = plan.days[d]
              if (!ts?.length) return null
              const buffer = plan.fit.bufferFrom && daysBetween(plan.fit.bufferFrom, d) >= 0
              return (
                <li key={d}>
                  <div className={s.dayHead}>
                    <b>{formatShort(d)}</b>
                    <span className="small muted num">
                      {buffer ? 'review time · ' : ''}
                      {ts.reduce((a, t) => a + t.minutes, 0)} min
                    </span>
                  </div>
                  <TaskList subject={subject} day={d} tasks={ts} progress={p} marks={marks} editable />
                </li>
              )
            })}
          </ol>
        </section>
      </div>

      <Settings plan={plan} onRebuild={rebuild} />
    </>
  )
}

function FitLine({ plan, onSettings }: { plan: PlanRecord; onSettings: (s: PlanSettings) => void }) {
  const f = plan.fit
  const st = plan.settings
  if (f.deadlinePassed)
    return (
      <div className={`${s.fit} ${s.fitBad}`} style={{ marginTop: 20 }}>
        The exam day has passed. Archive the subject in its config when you are done with it.
      </div>
    )
  if (!plan.deadline)
    return (
      <div className={s.fit} style={{ marginTop: 20 }}>
        {f.finish ? (
          <span>
            No target date: at <b className="num">{st.minutesPerDay} min</b> a study day you finish the roadmap around <b>{formatShort(f.finish)}</b>.
          </span>
        ) : (
          <span>Nothing left to plan: every topic is done. Reviews still come up each day.</span>
        )}
      </div>
    )
  if (f.fits) {
    const busy = f.busyDays ?? f.workDays
    const used = busy ? Math.round(f.workMinutes / busy) : 0
    return (
      <div className={s.fit} style={{ marginTop: 20 }}>
        <span>
          On track.{' '}
          {f.finish ? (
            <>
              About <b className="num">{used} of {st.minutesPerDay} min</b> a study day (plus reviews) until {formatShort(f.finish)}, when the planned work is done
            </>
          ) : (
            'Every topic is done'
          )}
          {f.bufferFrom ? `; from ${formatShort(f.bufferFrom)} the days are kept for review` : ''}.
        </span>
      </div>
    )
  }
  const need = f.needMinutesPerDay ?? st.minutesPerDay
  const missing = WEEK.find((d) => !st.days.includes(d))
  return (
    <div className={`${s.fit} ${s.fitBad}`} style={{ marginTop: 20, flexDirection: 'column', alignItems: 'flex-start' }}>
      <span>
        Doesn't fit: needs about <b className="num">{need} min</b> a study day to finish by {formatShort(plan.deadline)} (you set {st.minutesPerDay}). {f.unscheduled} {f.unscheduled === 1 ? 'task is' : 'tasks are'} left out.
      </span>
      <div className={q.tools}>
        <button type="button" className={q.primary} onClick={() => onSettings({ ...st, minutesPerDay: need })}>
          Use {need} min a day
        </button>
        {missing && (
          <button type="button" className={q.ghost} onClick={() => onSettings({ ...st, days: WEEK.filter((d) => st.days.includes(d) || d === missing) })}>
            Add {WD_LABEL[missing]} as a study day
          </button>
        )}
        <span className="small muted">or keep it: the last topics won't fit.</span>
      </div>
    </div>
  )
}

function DayTotals({ tasks, done }: { tasks: { minutes: number }[]; done: number }) {
  if (!tasks.length) return null
  return (
    <p className="small muted" style={{ marginTop: 8 }}>
      {done} of {tasks.length} done · {tasks.reduce((a, t) => a + t.minutes, 0)} min planned
    </p>
  )
}

function AddTask({ subjectId, day }: { subjectId: string; day: IsoDay }) {
  const [open, setOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [min, setMin] = useState(15)
  if (!open)
    return (
      <button type="button" className={s.linkBtn} style={{ marginTop: 10 }} onClick={() => setOpen(true)}>
        + Add a task
      </button>
    )
  return (
    <form
      className={s.addForm}
      onSubmit={(e) => {
        e.preventDefault()
        if (!title.trim()) return
        addCustom(subjectId, day, title.trim(), Math.max(1, min))
        setTitle('')
        setOpen(false)
      }}
    >
      <input className={s.text} placeholder="What will you do?" aria-label="Task" value={title} onChange={(e) => setTitle(e.target.value)} autoFocus />
      <input className={s.num} type="number" min={1} max={600} aria-label="Minutes" value={min} onChange={(e) => setMin(Number(e.target.value))} />
      <button type="submit" className={q.primary}>
        Add
      </button>
      <button type="button" className={q.ghost} onClick={() => setOpen(false)}>
        Cancel
      </button>
    </form>
  )
}

function Settings({ plan, onRebuild }: { plan: PlanRecord; onRebuild: (keep: boolean, s?: PlanSettings) => void }) {
  const [min, setMin] = useState(plan.settings.minutesPerDay)
  const [days, setDays] = useState<Weekday[]>(plan.settings.days)
  const next = { minutesPerDay: Math.max(5, min), days: WEEK.filter((d) => days.includes(d)) }
  const edited = plan.edited.length > 0
  return (
    <details className={s.settings}>
      <summary>Plan settings and rebuild</summary>
      <div className={s.settingsBody}>
        <label className={s.field}>
          Minutes per study day
          <input className={s.num} type="number" min={5} max={600} value={min} onChange={(e) => setMin(Number(e.target.value))} />
        </label>
        <div className={s.field}>
          Study days
          <div className={q.seg} role="group" aria-label="Study days">
            {WEEK.map((d) => (
              <button key={d} type="button" aria-pressed={days.includes(d)} onClick={() => setDays((cur) => (cur.includes(d) ? cur.filter((x) => x !== d) : [...cur, d]))}>
                {WD_LABEL[d]}
              </button>
            ))}
          </div>
        </div>
        <p className="small muted" style={{ margin: 0 }}>
          Built {formatShort(plan.generatedAt.slice(0, 10))}. Rebuilding plans from today; past days stay as they are.
        </p>
        <div className={q.tools}>
          {edited ? (
            <>
              <button type="button" className={q.primary} disabled={!next.days.length} onClick={() => onRebuild(true, next)}>
                Rebuild, keep my edited days
              </button>
              <button type="button" className={q.ghost} disabled={!next.days.length} onClick={() => onRebuild(false, next)}>
                Rebuild everything
              </button>
            </>
          ) : (
            <button type="button" className={q.primary} disabled={!next.days.length} onClick={() => onRebuild(false, next)}>
              Rebuild plan
            </button>
          )}
        </div>
      </div>
    </details>
  )
}
