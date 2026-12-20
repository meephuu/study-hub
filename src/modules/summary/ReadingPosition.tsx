import { useEffect, useState, type RefObject } from 'react'
import { Icon } from '@/components/ui/Icon'
import { capturePosition, clearPosition, loadPosition, resolvePosition, savePosition, setLastChapter } from './position'
import styles from './ReadingPosition.module.css'

/* Ported from exam-summary-template src/components/layout/ReadingPosition.tsx. Changed: saves through the
 * store (throttled), English text, the toast sits above the phone bottom bar, a saved block that no longer
 * exists scrolls to the top without a toast. */

interface Props {
  subjectId: string
  chapterId: string
  article: RefObject<HTMLElement | null>
}

const SAVE_MS = 400

/**
 * Render after the chapter content (inside the same Suspense) so it mounts once the content exists.
 * Scrolls back to where you left off, keeps saving as you scroll, and shows a small notice with "Back to top".
 */
export function ReadingPosition({ subjectId, chapterId, article }: Props) {
  const [resumed, setResumed] = useState(false)

  useEffect(() => {
    setLastChapter(subjectId, chapterId)
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
    const el = article.current
    if (!el) return
    let ready = false
    let cancelled = false

    const restore = async () => {
      // wait for web fonts so line heights (and so positions) are final
      await document.fonts?.ready
      if (cancelled) return
      const saved = loadPosition(subjectId, chapterId)
      const y = saved && saved.y > 200 ? resolvePosition(el, saved) : undefined
      if (y !== undefined) {
        window.scrollTo(0, Math.max(0, y))
        setResumed(true)
      } else {
        window.scrollTo(0, 0)
      }
      ready = true
    }

    const save = () => {
      // skip while restoring, and once React has swapped this chapter out of the page
      if (!ready || !el.isConnected) return
      if (window.scrollY < 50) clearPosition(subjectId, chapterId)
      else savePosition(subjectId, chapterId, capturePosition(el))
    }
    let timer = 0
    const onScroll = () => {
      if (timer) return
      timer = window.setTimeout(() => {
        timer = 0
        save()
      }, SAVE_MS)
    }

    restore()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('pagehide', save)
    return () => {
      cancelled = true
      save()
      window.clearTimeout(timer)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('pagehide', save)
    }
  }, [subjectId, chapterId, article])

  useEffect(() => {
    if (!resumed) return
    const t = window.setTimeout(() => setResumed(false), 5000)
    return () => window.clearTimeout(t)
  }, [resumed])

  if (!resumed) return null
  return (
    <div className={styles.toast} role="status">
      Back where you left off
      <button
        className={styles.btn}
        onClick={() => {
          window.scrollTo({ top: 0, behavior: 'smooth' })
          setResumed(false)
        }}
      >
        Back to top
      </button>
      <button className={styles.close} aria-label="Dismiss" onClick={() => setResumed(false)}>
        <Icon name="x" size={16} />
      </button>
    </div>
  )
}
