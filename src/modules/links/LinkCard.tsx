import type { CSSProperties } from 'react'
import { Icon } from '@/components/ui/Icon'
import type { indexOf } from '@/lib/content/contentIndex'
import { daysBetween, formatShort } from '@/lib/dates'
import s from './Links.module.css'

export type LinkItem = ReturnType<typeof indexOf>['links'][number]

const host = (url: string) => new URL(url).host.replace(/^www\./, '')

/** "Done", "Today", "Tomorrow", "in 5 days" for a link's own date (an exam). */
function when(date: string, now: string) {
  const d = daysBetween(now, date)
  if (d < 0) return { text: 'Done', done: true }
  if (d === 0) return { text: 'Today', done: false }
  if (d === 1) return { text: 'Tomorrow', done: false }
  return { text: `in ${d} days`, done: false }
}

/**
 * One external link as a preview card (Links page, Collection): picture, the link's own tab colour, title,
 * subtitle and note, its date (date only) or host. Hover: lift, a stroke in the tab colour, longer tab,
 * "Open site". Opens in a new tab; `onOpen` records it.
 */
export function LinkCard({ link: l, now, opened = false, onOpen }: { link: LinkItem; now: string; opened?: boolean; onOpen?: () => void }) {
  const w = l.date ? when(l.date, now) : null
  return (
    <a
      className={s.card}
      style={{ '--tab': l.color ?? 'var(--hl)' } as CSSProperties}
      href={l.url}
      target="_blank"
      rel="noopener noreferrer"
      onClick={onOpen}
      onAuxClick={onOpen}
    >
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
            <span className={s.when}>
              {w?.done ? <Icon name="check" size={13} /> : null}
              {w?.text}
            </span>
          </span>
        ) : (
          <span className={s.host}>{host(l.url)}</span>
        )}
        {opened && <span className={s.opened}>Opened</span>}
      </span>
    </a>
  )
}
