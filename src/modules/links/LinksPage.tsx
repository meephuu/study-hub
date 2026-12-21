import { useState, type CSSProperties } from 'react'
import { usePageTitle } from '@/app/title'
import { Icon } from '@/components/ui/Icon'
import { EmptyState } from '@/components/ui/SubjectBits'
import { indexOf } from '@/lib/content/contentIndex'
import { useRequiredSubject } from '@/lib/content/SubjectContext'
import { daysBetween, formatShort, today } from '@/lib/dates'
import { sectionsOf } from '@/modules/registry'
import { linksOpened, markLinkOpened } from '../linkStats'
import s from './Links.module.css'

type LinkItem = ReturnType<typeof indexOf>['links'][number]

const host = (url: string) => new URL(url).host.replace(/^www\./, '')

/** "Done", "Today", "Tomorrow", "in 5 days" for a link's own date (an exam). */
function when(date: string, now: string) {
  const d = daysBetween(now, date)
  if (d < 0) return { text: 'Done', done: true }
  if (d === 0) return { text: 'Today', done: false }
  if (d === 1) return { text: 'Tomorrow', done: false }
  return { text: `in ${d} days`, done: false }
}

/** `/:subject/links` – external resources as preview cards (DESIGN §5.6): picture, tab colour, date, open ↗. */
export default function LinksPage() {
  const subject = useRequiredSubject()
  const section = sectionsOf(subject).find((x) => x.id === 'links')!
  usePageTitle(section.title, subject.shortTitle)
  const links = indexOf(subject.id).links
  const [opened, setOpened] = useState(() => linksOpened(subject))
  const now = today()

  if (!links.length) {
    return (
      <div className={s.page}>
        <div className={s.kind}>{subject.shortTitle}</div>
        <h1 className={s.h1}>{section.title}</h1>
        <EmptyState>No links yet. Add a links.json to this subject's folder.</EmptyState>
      </div>
    )
  }

  const dated = links.filter((l) => l.date).map((l) => l.date!).sort()
  const done = dated.filter((d) => d < now).length
  const open = (l: LinkItem) => {
    markLinkOpened(subject.id, l.id)
    setOpened((o) => new Set(o).add(l.id))
  }

  // group by section, keeping file order
  const groups = new Map<string, LinkItem[]>()
  links.forEach((l) => groups.set(l.section ?? '', [...(groups.get(l.section ?? '') ?? []), l]))

  return (
    <div className={s.page}>
      <header className={s.head}>
        <div className={s.kind}>
          {subject.type === 'course' ? 'Course' : 'Skill'}
          {subject.examLabel ? ` · ${subject.examLabel}` : ''}
        </div>
        <h1 className={s.h1}>{subject.title}</h1>
        <p className={s.lede}>
          <span className="num">{links.length}</span> {section.title.toLowerCase()}
          {dated.length > 1 && (
            <>
              {' '}
              · {formatShort(dated[0])} – {formatShort(dated[dated.length - 1])}
            </>
          )}
          {dated.length > 0 && (
            <span className={s.tally}>
              {done === dated.length ? (
                <>
                  <Icon name="check" size={14} /> all done
                </>
              ) : (
                <>
                  <span className="num">{done}</span> of <span className="num">{dated.length}</span> done
                </>
              )}
            </span>
          )}
        </p>
      </header>

      {[...groups].map(([name, items]) => (
        <section key={name || 'all'} className={s.group}>
          {name && <h2 className={s.h2}>{name}</h2>}
          <ul className={s.grid}>
            {items.map((l, i) => {
              const w = l.date ? when(l.date, now) : null
              return (
                <li key={l.id} className={s.item} style={{ '--tab': l.color ?? 'var(--hl)', '--i': i } as CSSProperties}>
                  <a className={s.card} href={l.url} target="_blank" rel="noopener noreferrer" onClick={() => open(l)} onAuxClick={() => open(l)}>
                    <span className={s.tab} aria-hidden />
                    <span className={s.shot}>
                      {l.image ? <img src={l.image} alt="" loading="lazy" decoding="async" /> : <span className={s.noShot}>{host(l.url)}</span>}
                      <span className={s.openPill}>
                        Open site <Icon name="external" size={14} />
                      </span>
                    </span>
                    <span className={s.body}>
                      <span className={s.title}>{l.title}</span>
                      {l.subtitle && <span className={`${s.sub} num`}>{l.subtitle}</span>}
                      {l.note && <span className={s.note}>{l.note}</span>}
                    </span>
                    <span className={s.foot}>
                      {l.date ? (
                        <span className={`${s.date} ${w?.done ? s.past : ''}`}>
                          <span className={s.dot} aria-hidden />
                          {l.dateLabel ?? 'Date'} · {formatShort(l.date)}
                          <span className={s.when}>{w?.done ? <Icon name="check" size={13} /> : null}{w?.text}</span>
                        </span>
                      ) : (
                        <span className={s.host}>{host(l.url)}</span>
                      )}
                      {opened.has(l.id) && <span className={s.opened}>Opened</span>}
                    </span>
                  </a>
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </div>
  )
}
