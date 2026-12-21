import type { CSSProperties } from 'react'
import { Link, useSearchParams } from 'react-router'
import { usePageTitle } from '@/app/title'
import { Icon } from '@/components/ui/Icon'
import { indexOf } from '@/lib/content/contentIndex'
import { useRequiredSubject } from '@/lib/content/SubjectContext'
import { youtubeThumb } from '@/lib/youtube'
import type { Section } from '@/modules/registry'
import { useSubjectProgress } from '@/modules/stats'
import { markLinkDone, markLinkOpened } from '../linkStats'
import type { LinkItem } from './LinkCard'
import { PracticeCard, quizBadge, type QuizInfo } from './PracticeCard'
import { SectionIntro } from './SectionIntro'
import s from './Links.module.css'
import p from './Practice.module.css'

type LinkSection = ReturnType<typeof indexOf>['linkSections'][number]

interface Chip {
  key: string
  label: string
  test: (l: LinkItem) => boolean
}

const words = (id: string) => id.replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase())

/** Chips from the data (no subject words here): one per section, one per tag that isn't a section's tag, "Has quiz". */
export function buildChips(sections: LinkSection[], tagLabels: { id: string; label: string }[], links: LinkItem[]): Chip[] {
  const sectionTags = new Set(sections.flatMap((x) => x.tags ?? []))
  const chips: Chip[] = sections
    .filter((sec) => links.some((l) => l.section === sec.id))
    .map((sec) => ({
      key: `s:${sec.id}`,
      label: sec.short ?? sec.title,
      test: (l) => l.section === sec.id || (l.tags ?? []).some((t) => sec.tags?.includes(t)),
    }))
  const label = new Map(tagLabels.map((t) => [t.id, t.label]))
  const tags = [...new Set(links.flatMap((l) => l.tags ?? []))].filter((t) => !sectionTags.has(t))
  for (const t of tags)
    chips.push({
      key: `t:${t}`,
      label: label.get(t) ?? words(t),
      test: (l) => (l.tags ?? []).includes(t),
    })
  if (links.some((l) => l.quiz)) chips.push({ key: 'quiz', label: 'Has quiz', test: (l) => !!l.quiz })
  return chips
}

/** `/:subject/links` with sections: practice videos and sites (docs/TOEIC-LISTENING.md §3). */
export function PracticeList({ section }: { section: Section }) {
  const subject = useRequiredSubject()
  usePageTitle(section.title, subject.shortTitle)
  const idx = indexOf(subject.id)
  const links = idx.links
  const progress = useSubjectProgress(subject)
  const st = progress.links
  const [params, setParams] = useSearchParams()
  const chips = buildChips(idx.linkSections, idx.linkTags, links)
  const active = chips.find((c) => c.key === params.get('f'))
  const quizInfo = new Map<string, QuizInfo>(idx.quiz.map((q) => [q.id, { kind: q.kind, questions: q.questions }]))
  const videoTo = (l: LinkItem) => (l.youtube ? `${section.to}/${l.id}` : undefined)

  const pick = (key: string | null) => {
    const next = new URLSearchParams(params)
    if (key) next.set('f', key)
    else next.delete('f')
    setParams(next, { replace: true, preventScrollReset: true })
  }

  const next = st.next
  const nextQuiz = next?.quiz ? quizInfo.get(next.quiz) : undefined

  return (
    <div className={s.page}>
      <header className={`${s.head} ${p.head}`}>
        <div>
          <div className={s.kind}>{subject.shortTitle}</div>
          <h1 className={s.h1}>{section.title}</h1>
        </div>
        <p className={p.stats}>
          <span>
            <span className="num">{st.done}</span> of <span className="num">{st.total}</span> done
          </span>
          <span>
            <span className="num">{st.minutesThisWeek}</span> min this week
          </span>
          {st.quizAverage !== null && (
            <span>
              quiz avg <span className="num">{Math.round(st.quizAverage * 100)}%</span>
            </span>
          )}
        </p>
      </header>

      {next && (
        <section className={p.next} aria-label="Next up">
          {next.youtube && <img className={p.nextThumb} src={youtubeThumb(next.youtube.id)} alt="" loading="lazy" />}
          <div className={p.nextText}>
            <div className={p.nextLabel}>Next up</div>
            <div className={p.nextTitle}>{next.title}</div>
            <div className="small muted">
              {[next.minutes && `${next.minutes} min`, nextQuiz && quizBadge(nextQuiz), !next.youtube && new URL(next.url).host.replace(/^www\./, '')]
                .filter(Boolean)
                .join(' · ')}
            </div>
          </div>
          {next.youtube ? (
            <Link className={p.start} to={videoTo(next)!}>
              Start <Icon name="right" size={16} />
            </Link>
          ) : (
            <a className={p.start} href={next.url} target="_blank" rel="noopener noreferrer" onClick={() => markLinkOpened(subject.id, next.id)}>
              Open <Icon name="external" size={16} />
            </a>
          )}
        </section>
      )}
      {!next && st.total > 0 && (
        <p className={p.allDone}>
          <Icon name="check" size={16} /> Everything here is done. Replay the ones with the lowest quiz score.
        </p>
      )}

      <div className={p.chips} role="group" aria-label="Filter">
        <button type="button" aria-pressed={!active} onClick={() => pick(null)}>
          All
        </button>
        {chips.map((c) => (
          <button key={c.key} type="button" aria-pressed={active?.key === c.key} onClick={() => pick(active?.key === c.key ? null : c.key)}>
            {c.label}
          </button>
        ))}
      </div>

      {idx.linkSections.map((sec) => {
        const all = links.filter((l) => l.section === sec.id)
        // a section chip also keeps other sections' links that carry its tags (a full test under "Part 2"), in their own section
        const shown = active ? all.filter(active.test) : all
        if (shown.length === 0) return null
        const doneN = all.filter((l) => st.byId.get(l.id)?.done).length
        return (
          <section key={sec.id} className={`${s.group} ${p.group}`} aria-labelledby={`sec-${sec.id}`}>
            <div className={p.groupHead}>
              <h2 className={s.h2} id={`sec-${sec.id}`}>
                {sec.title}
              </h2>
              {all.length > 0 && (
                <span className={`${p.groupDone} num`}>
                  {doneN} of {all.length} done
                </span>
              )}
            </div>
            {sec.introHtml && <SectionIntro section={sec} />}
            <ul className={`${s.grid} ${p.grid}`}>
              {shown.map((l, i) => (
                <li key={l.id} className={s.item} style={{ '--i': i } as CSSProperties}>
                  <PracticeCard
                    link={l}
                    to={videoTo(l)}
                    state={st.byId.get(l.id)}
                    quiz={l.quiz ? quizInfo.get(l.quiz) : undefined}
                    onOpen={() => markLinkOpened(subject.id, l.id)}
                    onMarkDone={(d) => markLinkDone(subject.id, l.id, d)}
                  />
                </li>
              ))}
            </ul>
          </section>
        )
      })}
    </div>
  )
}
