import { useState, type CSSProperties } from 'react'
import { Route, Routes, useParams } from 'react-router'
import { usePageTitle } from '@/app/title'
import { Icon } from '@/components/ui/Icon'
import { EmptyState } from '@/components/ui/SubjectBits'
import { indexOf } from '@/lib/content/contentIndex'
import { useRequiredSubject } from '@/lib/content/SubjectContext'
import { formatShort, today } from '@/lib/dates'
import { sectionsOf } from '@/modules/registry'
import { linksOpened, markLinkOpened } from '../linkStats'
import { LinkCard, type LinkItem } from './LinkCard'
import { PracticeList } from './PracticeList'
import { VideoPage } from './VideoPage'
import s from './Links.module.css'

/**
 * Everything under `/:subject/links/*`: the list, and one video page per YouTube link (`/:subject/links/:id`).
 * The list has two looks, picked by the data: a links.json with `sections` gets the practice page (sections with
 * folded intros, chips, Next up, stats; docs/TOEIC-LISTENING.md §3), one without keeps the plain card grid.
 */
export default function LinksPage() {
  const subject = useRequiredSubject()
  const section = sectionsOf(subject).find((x) => x.id === 'links')!
  const practice = indexOf(subject.id).linkSections.length > 0
  return (
    <Routes>
      <Route index element={practice ? <PracticeList section={section} /> : <SiteList />} />
      <Route path=":id" element={<VideoRoute />} />
    </Routes>
  )
}

function VideoRoute() {
  const { id = '' } = useParams()
  const subject = useRequiredSubject()
  const section = sectionsOf(subject).find((x) => x.id === 'links')!
  return <VideoPage key={id} section={section} linkId={id} />
}

/** `/:subject/links` without sections – external resources as preview cards (DESIGN §5.6): picture, tab colour, date, open ↗. */
function SiteList() {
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

  const dated = links
    .filter((l) => l.date)
    .map((l) => l.date!)
    .sort()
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
              return (
                <li key={l.id} className={s.item} style={{ '--i': i } as CSSProperties}>
                  <LinkCard link={l} now={now} opened={opened.has(l.id)} onOpen={() => open(l)} />
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </div>
  )
}
