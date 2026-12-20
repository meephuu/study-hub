import type { Heading } from '@/lib/hooks'
import { useActiveHeading } from '@/lib/hooks'
import styles from './TableOfContents.module.css'

/* Ported from exam-summary-template src/components/layout/TableOfContents.tsx. Changed: English label,
 * mockup look (hairline rail, the active row marked in the subject ink), no numbers on extra pages. */

interface Props {
  headings: Heading[]
  numbered?: boolean
  onPick?: () => void
  /** visual variant: right column / sidebar ('rail') or the collapsible box at the top of a chapter ('box') */
  variant?: 'rail' | 'box'
}

/** "On this page": the chapter's ## sections, highlighting the one on screen. */
export function TableOfContents({ headings, numbered = true, onPick, variant = 'rail' }: Props) {
  const active = useActiveHeading(headings)
  if (!headings.length) return null
  return (
    <ol className={`${styles.list} ${variant === 'box' ? styles.box : ''}`}>
      {headings.map((h, i) => (
        <li key={h.id}>
          <a
            href={`#${h.id}`}
            className={`${styles.link} ${active === h.id ? styles.on : ''}`}
            aria-current={active === h.id ? 'location' : undefined}
            onClick={(e) => {
              e.preventDefault()
              // close a drawer / collapsible first: the layout change would cut a running smooth scroll short
              onPick?.()
              requestAnimationFrame(() => document.getElementById(h.id)?.scrollIntoView({ behavior: 'smooth' }))
              history.replaceState(history.state, '', `#${h.id}`)
            }}
          >
            {numbered && <span className={styles.num}>{i + 1}</span>}
            <span>{h.text}</span>
          </a>
        </li>
      ))}
    </ol>
  )
}
