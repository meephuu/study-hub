import { Link } from 'react-router'
import { usePageTitle } from '@/app/title'
import { EmptyState, Countdown } from '@/components/ui/SubjectBits'
import { Icon } from '@/components/ui/Icon'
import { indexOf } from '@/lib/content/contentIndex'
import { deadlineOf } from '@/lib/content/registry'
import { useRequiredSubject } from '@/lib/content/SubjectContext'
import type { SubjectConfig } from '@/lib/content/subject'
import { formatShort } from '@/lib/dates'
import { store } from '@/lib/store'
import { sectionsOf } from '@/modules/registry'
import { markLinkOpened } from '../linkStats'
import { roadmapNs, useSubjectProgress } from '../stats'
import type { LinkStatus, StageStatus, TopicStatus } from './completion'
import q from '../quiz/Quiz.module.css'
import s from './Roadmap.module.css'

const hrs = (h: number) => (h === 0 ? '0 h' : h < 1 ? `${Math.round(h * 60)} min` : `${Math.round(h * 10) / 10} h`)

/** `/:subject/roadmap` – the stages as one path from now to the target (DESIGN §5.4). */
export default function RoadmapPage() {
  const subject = useRequiredSubject()
  const section = sectionsOf(subject).find((x) => x.id === 'roadmap')!
  usePageTitle(section.title, subject.shortTitle)
  const p = useSubjectProgress(subject)
  const rm = p.roadmap

  if (!rm) {
    return (
      <div className={q.page}>
        <div className={q.kind}>{subject.shortTitle}</div>
        <h1 className={q.h1}>{section.title}</h1>
        <EmptyState>This subject has no roadmap yet. Add a roadmap.json to its folder to see the stages here.</EmptyState>
      </div>
    )
  }

  const left = rm.hours - rm.doneHours
  const deadline = deadlineOf(subject)
  return (
    <div className={q.page}>
      <div className={q.kind}>{subject.shortTitle}</div>
      <h1 className={q.h1}>{section.title}</h1>
      <div className={s.head}>
        <div>
          <div className={s.meter} aria-hidden>
            <i style={{ width: `${rm.hours ? (rm.doneHours / rm.hours) * 100 : 0}%` }} />
          </div>
          <div className="small muted">
            {hrs(rm.doneHours)} of {hrs(rm.hours)} done · about {hrs(left)} left ·{' '}
            {rm.current < rm.stages.length ? `now on stage ${rm.current + 1} of ${rm.stages.length}` : 'every stage done'}
          </div>
        </div>
      </div>

      <ol className={s.path}>
        <li className={`${s.node} ${s.start}`}>
          <span className={s.dot} aria-hidden />
          <div className={s.startText}>Now</div>
        </li>
        {rm.stages.map((st, i) => (
          <Stage key={st.id} subject={subject} stage={st} n={i + 1} state={st.done ? 'done' : i === rm.current ? 'current' : 'later'} />
        ))}
        <li className={`${s.node} ${s.end}`}>
          <span className={s.dot} aria-hidden>
            <Icon name="check" size={14} />
          </span>
          <div className={s.endCard}>
            <div>
              <div className={s.endTitle}>{subject.goal?.label ?? subject.examLabel ?? 'Target'}</div>
              <div className="small muted">{deadline ? formatShort(deadline) : 'No date set: the plan runs at your pace.'}</div>
            </div>
            {deadline && <Countdown subject={subject} label="days to go" />}
          </div>
        </li>
      </ol>
    </div>
  )
}

function Stage({ subject, stage, n, state }: { subject: SubjectConfig; stage: StageStatus; n: number; state: 'done' | 'current' | 'later' }) {
  return (
    <li className={`${s.node} ${s[state]}`}>
      <span className={s.dot} aria-hidden>
        {state === 'done' ? <Icon name="check" size={14} /> : n}
      </span>
      <section className={s.stage} aria-label={`Stage ${n}: ${stage.title}`}>
        <header className={s.stageHead}>
          <div>
            <div className={s.stageKicker}>
              Stage {n}
              {state === 'current' && <span className={s.nowTag}>Now</span>}
              {state === 'done' && <span className={s.doneTag}>Done</span>}
            </div>
            <h2 className={s.stageTitle}>{stage.title}</h2>
            {stage.goal && <p className={s.goal}>{stage.goal}</p>}
          </div>
          <div className={`${s.stageHours} num`}>
            {hrs(stage.doneHours)} / {hrs(stage.hours)}
          </div>
        </header>
        <ul className={s.topics}>
          {stage.topics.map((t) => (
            <Topic key={t.id} subject={subject} topic={t} />
          ))}
        </ul>
      </section>
    </li>
  )
}

function Topic({ subject, topic }: { subject: SubjectConfig; topic: TopicStatus }) {
  const ns = roadmapNs(subject.id)
  const setManual = (v: boolean | undefined) => (v === undefined ? store.delete(ns, `manual:${topic.id}`) : store.set(ns, `manual:${topic.id}`, v))
  return (
    <li className={`${s.topic} ${topic.done ? s.topicDone : ''}`}>
      <div className={s.topicHead}>
        <span className={s.tick} aria-hidden>
          {topic.done && <Icon name="check" size={14} />}
        </span>
        <span className={s.topicTitle}>{topic.title}</span>
        <span className="small muted num">{hrs(topic.hours)}</span>
      </div>
      {topic.links.length > 0 && (
        <ul className={s.links}>
          {topic.links.map((l, i) => (
            <LinkRow key={i} subject={subject} l={l} />
          ))}
        </ul>
      )}
      <div className={s.topicFoot}>
        {topic.manual !== undefined ? (
          <>
            <span className="small muted">{topic.manual ? 'Marked done by you' : 'Marked not done by you'}</span>
            <button type="button" className={s.textBtn} onClick={() => setManual(undefined)}>
              Use the ticks again
            </button>
          </>
        ) : topic.done ? (
          <button type="button" className={s.textBtn} onClick={() => setManual(false)}>
            Not done yet
          </button>
        ) : (
          <button type="button" className={s.textBtn} onClick={() => setManual(true)}>
            Mark done
          </button>
        )}
      </div>
    </li>
  )
}

function LinkRow({ subject, l }: { subject: SubjectConfig; l: LinkStatus }) {
  const idx = indexOf(subject.id)
  const sec = (id: string) => sectionsOf(subject).find((x) => x.id === id)
  let label = l.ref
  let to: string | undefined
  let href: string | undefined
  if (l.kind === 'chapter') {
    const c = idx.chapters.find((x) => x.id === l.ref)
    label = `Read: ${c?.title ?? l.ref}`
    const m = sec('summary')
    if (m) to = `${m.to}/${l.ref}`
  } else if (l.kind === 'quiz') {
    label = `Quiz: ${idx.quiz.find((x) => x.id === l.ref)?.title ?? l.ref}`
    const m = sec('quiz')
    if (m) to = `${m.to}/${l.ref}`
  } else if (l.kind === 'deck') {
    label = `Cards: ${idx.decks.find((x) => x.id === l.ref)?.title ?? l.ref}`
    const m = sec('flashcards')
    if (m) to = `${m.to}/${l.ref}`
  } else {
    const k = idx.links.find((x) => x.id === l.ref)
    label = k?.title ?? l.ref
    href = k?.url
  }
  return (
    <li className={s.link}>
      <span className={`${s.mini} ${l.met ? s.miniOn : ''}`} aria-label={l.met ? 'met' : 'not met yet'}>
        {l.met && <Icon name="check" size={11} />}
      </span>
      {to ? (
        <Link to={to}>{label}</Link>
      ) : href ? (
        <a href={href} target="_blank" rel="noreferrer" onClick={() => markLinkOpened(subject.id, l.ref)}>
          {label} ↗
        </a>
      ) : (
        <span>{label}</span>
      )}
      <span className={`${s.crit} small muted`}>
        {l.criterion}
        {!l.met && l.progress > 0 && ` · ${Math.round(l.progress * 100)} % there`}
      </span>
    </li>
  )
}
