import { Suspense, use, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { usePageTitle } from '@/app/title'
import { SoonBadge } from '@/components/layout/ComingSoon'
import { EmptyState } from '@/components/ui/SubjectBits'
import { useRequiredSubject } from '@/lib/content/SubjectContext'
import type { Section } from '@/modules/registry'
import { loadAllSets, pct, setIndexOf, setScore, SHOW_DRAFTS, topicStats, wrongPool, type QuizSetData } from './data'
import { useQuizRecords } from './SetBody'
import s from './Quiz.module.css'

/* Dis-Sys `QuizOverview` (total score, per-set bars) as its own page, plus the per-topic accuracy table and
 * "Retry wrong answers" (DESIGN §5.2). The template's page-wide filter moved onto each set's page. */

export function QuizOverview({ section }: { section: Section }) {
  const subject = useRequiredSubject()
  usePageTitle(section.title, subject.shortTitle)
  const index = setIndexOf(subject)
  return (
    <div className={s.page}>
      <div className={s.kind}>{subject.shortTitle}</div>
      <h1 className={s.h1}>{section.title}</h1>
      {index.length === 0 ? (
        <EmptyState>No question sets yet. They appear here once a set file is added to this subject.</EmptyState>
      ) : (
        <Suspense fallback={<p className="muted">Loading question sets…</p>}>
          <Overview section={section} promise={loadAllSets(subject)} />
        </Suspense>
      )}
    </div>
  )
}

function Overview({ section, promise }: { section: Section; promise: Promise<QuizSetData[]> }) {
  const subject = useRequiredSubject()
  const navigate = useNavigate()
  const sets = use(promise)
  const recs = useQuizRecords(subject.id)
  const [topic, setTopic] = useState('')
  const [allTopics, setAllTopics] = useState(false)
  const scores = new Map(sets.map((x) => [x.id, setScore(x, recs)]))
  const total = sets.reduce((a, x) => a + x.questions.length, 0)
  const done = [...scores.values()].reduce((a, x) => a + x.done, 0)
  const right = [...scores.values()].reduce((a, x) => a + x.right, 0)
  const topics = topicStats(sets, recs)
  const pool = wrongPool(sets, recs, topic || undefined)
  const shownTopics = allTopics ? topics : topics.slice(0, 8)
  const hidden = setIndexOf(subject).filter((x) => x.status === 'draft' && !SHOW_DRAFTS)

  return (
    <>
      <div className={s.summary}>
        <div>
          <div className={`${s.big} num`}>
            {right}
            <span> / {total}</span>
          </div>
          <div className="small muted">
            correct · {done} of {total} answered{done > 0 && ` · ${pct(right, done)}% of answered`}
          </div>
        </div>
        <div className={s.retryBox}>
          <label className={s.selectLabel}>
            <span className="visually-hidden">Topic</span>
            <select value={topic} onChange={(e) => setTopic(e.target.value)} className={s.select}>
              <option value="">All topics</option>
              {topics.map((t) => (
                <option key={t.key} value={t.key}>
                  {t.kind === 'tag' ? `#${t.label}` : t.label}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            className={s.primary}
            disabled={pool.length === 0}
            onClick={() => navigate(`${section.to}/retry${topic ? `?topic=${encodeURIComponent(topic)}` : ''}`)}
          >
            Retry wrong answers{pool.length ? ` (${pool.length})` : ''}
          </button>
        </div>
      </div>

      <h2 className={s.h2}>Question sets</h2>
      <ul className={s.sets}>
        {sets.map((x) => {
          const sc = scores.get(x.id)!
          return (
            <li key={x.id}>
              <Link to={`${section.to}/${x.id}`} className={s.setRow}>
                <span className={s.setName}>
                  <span className={s.setRowTitle}>
                    {x.title}
                    {x.status === 'draft' && <span className={s.badge}>Draft</span>}
                  </span>
                  <span className="small muted">
                    {x.questions.length} questions{x.topic ? ` · ${x.topic}` : ''}
                  </span>
                </span>
                <span className={s.bar} aria-hidden>
                  <i className={s.pRight} style={{ width: `${pct(sc.right, sc.total)}%` }} />
                  <i className={s.pWrong} style={{ width: `${pct(sc.wrong, sc.total)}%` }} />
                </span>
                <span className={`${s.rowScore} num`}>
                  {sc.done === 0 ? 'Not started' : `${sc.right}/${sc.total}`}
                </span>
              </Link>
            </li>
          )
        })}
        {hidden.map((x) => (
          <li key={x.id}>
            <span className={`${s.setRow} ${s.soonRow}`}>
              <span className={s.setName}>
                <span className={s.setRowTitle}>{x.title}</span>
              </span>
              <SoonBadge />
            </span>
          </li>
        ))}
      </ul>

      {topics.length > 0 && (
        <>
          <h2 className={s.h2}>By topic</h2>
          <p className="small muted" style={{ margin: '-4px 0 10px' }}>
            Weakest first. Accuracy counts your latest answer to each question; first try counts only your first answer.
          </p>
          <div className={s.tableWrap}>
            <table className={s.table}>
              <thead>
                <tr>
                  <th>Topic</th>
                  <th className={s.r}>Answered</th>
                  <th className={s.r}>Accuracy</th>
                  <th className={s.r}>First try</th>
                </tr>
              </thead>
              <tbody>
                {shownTopics.map((t) => (
                  <tr key={t.key}>
                    <td>{t.kind === 'tag' ? <span className={s.tag}>#{t.label}</span> : t.label}</td>
                    <td className={`${s.r} num`}>
                      {t.answered}/{t.total}
                    </td>
                    <td className={`${s.r} num`}>{t.answered ? `${pct(t.right, t.answered)}%` : '–'}</td>
                    <td className={`${s.r} num muted`}>{t.firstTried ? `${pct(t.firstRight, t.firstTried)}%` : '–'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {topics.length > 8 && (
            <button type="button" className={s.ghost} style={{ marginTop: 10 }} onClick={() => setAllTopics(!allTopics)}>
              {allTopics ? 'Show fewer' : `Show all ${topics.length} topics`}
            </button>
          )}
        </>
      )}
    </>
  )
}
