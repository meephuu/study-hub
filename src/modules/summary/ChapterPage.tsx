import { Suspense, use, useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { Link } from 'react-router'
import { usePageTitle } from '@/app/title'
import { CalloutLegend } from '@/components/content/Callout'
import { mdxComponents } from '@/components/content/mdxComponents'
import { ComingSoon } from '@/components/layout/ComingSoon'
import { setOutline } from '@/components/layout/outline'
import { PageSearch } from '@/components/layout/PageSearch'
import { TableOfContents } from '@/components/layout/TableOfContents'
import { FloatingPanel } from '@/components/panel/FloatingPanel'
import { buttonClass } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { useRequiredSubject } from '@/lib/content/SubjectContext'
import type { SubjectConfig, SubjectWidgets } from '@/lib/content/subject'
import { useHeadings } from '@/lib/hooks'
import { dayOf, formatShort } from '@/lib/dates'
import { store, useProgress } from '@/lib/store'
import { type Section } from '@/modules/registry'
import { applyChapterAccent } from '@/styles/themes'
import { chapterContent, chapterLabel, findChapter, isOpenable, KEYS, neighbours, sourceLine, summaryNs, type Chapter, type ReadMark } from './chapters'
import { ReadingPosition } from './ReadingPosition'
import { ReadingProgress } from './ReadingProgress'
import styles from './ChapterPage.module.css'

/** `/:subject/summary/:chapter` – the template's reading page (DESIGN §5.1). */
export function ChapterPage({ section, chapterId }: { section: Section; chapterId: string }) {
  const subject = useRequiredSubject()
  const chapter = findChapter(subject, chapterId)
  const back = { to: section.to, label: `Back to ${section.title}` }

  if (!chapter || !chapterContent(subject.id, chapter.id)) return <Missing title="Chapter not found" back={back} text={`There is no chapter "${chapterId}" in ${subject.shortTitle} ${section.title}.`} />
  if (!isOpenable(chapter)) return <Missing title={chapter.title} back={back} text="This chapter isn't written yet. Coming soon." />
  return <ChapterView key={chapter.id} subject={subject} section={section} chapter={chapter} />
}

function Missing({ title, text, back }: { title: string; text: string; back: { to: string; label: string } }) {
  const subject = useRequiredSubject()
  usePageTitle(title, subject.shortTitle)
  return (
    <ComingSoon title={title} back={back}>
      {text}
    </ComingSoon>
  )
}

/* subject widgets (MDX components + floating-panel tabs) load once per subject */
const widgetCache = new Map<string, Promise<SubjectWidgets>>()
function widgetsOf(s: SubjectConfig): Promise<SubjectWidgets> {
  let p = widgetCache.get(s.id)
  if (!p) {
    p = s.widgets ? s.widgets().catch((e) => (console.error(`Study Hub: ${s.id}/widgets failed to load`, e), {})) : Promise.resolve({})
    widgetCache.set(s.id, p)
  }
  return p
}

function ChapterView({ subject, section, chapter }: { subject: SubjectConfig; section: Section; chapter: Chapter }) {
  usePageTitle(chapter.subtitle, subject.shortTitle)
  const articleRef = useRef<HTMLDivElement>(null)
  const headings = useHeadings(articleRef, chapter.id)
  const numbered = chapter.group === 'lesson'
  const [tocOpen, setTocOpen] = useState(false)
  // "Mark as unread" stops the end-of-chapter timer from marking it again during this visit
  const [autoRead, setAutoRead] = useState(true)
  const ns = summaryNs(subject.id)
  const [read, setRead] = useProgress<ReadMark>(ns, KEYS.read(chapter.id))
  const { prev, next } = neighbours(subject, chapter.id)
  const source = sourceLine(subject, chapter)

  useLayoutEffect(() => {
    applyChapterAccent(chapter.accent)
    return () => applyChapterAccent(undefined)
  }, [chapter.accent])

  useEffect(() => {
    setOutline({ section: section.to, headings, numbered })
    return () => setOutline(null)
  }, [section.to, headings, numbered])

  return (
    <>
      <ReadingProgress />
      <PageSearch root={articleRef} pageKey={chapter.id} />
      <div className={styles.chap}>
        <article className={styles.article}>
          <header className={styles.head}>
            <div className={styles.row}>
              <div className={styles.no} aria-hidden>
                {chapter.no}
              </div>
              <div className={styles.titles}>
                <div className={styles.kicker}>
                  {subject.shortTitle} {section.title} · {chapterLabel(chapter)}
                </div>
                <h1 className={styles.h1}>{chapter.title}</h1>
              </div>
            </div>
            <p className={styles.lead}>
              {[source && `Based on ${source}`, chapter.blurb, `${chapter.minutes} min read`].filter(Boolean).join(' · ')}
              {chapter.status === 'draft' && <span className={styles.badge}>Draft</span>}
              {subject.sample && <span className={styles.badge}>Sample content</span>}
            </p>
            {numbered && <CalloutLegend />}
          </header>

          {headings.length > 0 && (
            <details className={styles.tocBox} open={tocOpen} onToggle={(e) => setTocOpen(e.currentTarget.open)}>
              <summary>
                On this page <span className="muted num">· {headings.length}</span>
              </summary>
              <TableOfContents headings={headings} numbered={numbered} variant="box" onPick={() => setTocOpen(false)} />
            </details>
          )}

          <div
            ref={articleRef}
            className="prose"
            data-prose={subject.style?.prose}
            data-group={chapter.group}
            lang={chapter.lang ?? subject.lang}
          >
            <Suspense fallback={<p className="muted">Loading chapter…</p>}>
              <ChapterBody
                subject={subject}
                chapter={chapter}
                articleRef={articleRef}
                end={
                  <EndOfChapter
                    enabled={autoRead && !read}
                    onReached={() => store.get(ns, KEYS.read(chapter.id)) || setRead({ at: new Date().toISOString(), how: 'scrolled' })}
                  />
                }
              />
            </Suspense>
          </div>

          <footer className={styles.foot}>
            <div className={styles.readState}>
              {read ? (
                <>
                  <span className={styles.done}>
                    <Check /> Read · {formatShort(dayOf(read.at))}
                  </span>
                  <button
                    className={buttonClass('quiet', 'sm')}
                    onClick={() => {
                      setAutoRead(false)
                      setRead(undefined)
                    }}
                  >
                    Mark as unread
                  </button>
                </>
              ) : (
                <button className={buttonClass('ghost', 'sm')} onClick={() => setRead({ at: new Date().toISOString(), how: 'marked' })}>
                  Mark as read
                </button>
              )}
            </div>
            <nav className={styles.pager} aria-label="Chapters">
              {prev && (
                <Link to={`${section.to}/${prev.id}`} className={styles.pageLink} rel="prev">
                  <span className={styles.pageDir}>
                    <Icon name="left" size={14} /> Previous
                  </span>
                  <span className={styles.pageName}>{prev.subtitle}</span>
                </Link>
              )}
              {next ? (
                <Link to={`${section.to}/${next.id}`} className={`${styles.pageLink} ${styles.nextLink}`} rel="next">
                  <span className={styles.pageDir}>
                    Next <Icon name="right" size={14} />
                  </span>
                  <span className={styles.pageName}>{next.subtitle}</span>
                </Link>
              ) : (
                <Link to={section.to} className={`${styles.pageLink} ${styles.nextLink}`}>
                  <span className={styles.pageDir}>Last chapter</span>
                  <span className={styles.pageName}>All chapters</span>
                </Link>
              )}
            </nav>
          </footer>
        </article>

        {headings.length > 0 && (
          <nav className={styles.toc} aria-label="On this page">
            <div className={styles.tocLabel}>On this page</div>
            <TableOfContents headings={headings} numbered={numbered} />
          </nav>
        )}
      </div>
    </>
  )
}

/** The MDX itself (suspends until the chapter chunk and the subject's widgets are loaded). */
function ChapterBody({ subject, chapter, articleRef, end }: { subject: SubjectConfig; chapter: Chapter; articleRef: RefObject<HTMLDivElement | null>; end: ReactNode }) {
  const widgets = use(widgetsOf(subject))
  const Content = chapterContent(subject.id, chapter.id)!
  const components = { ...mdxComponents, ...widgets.mdxComponents }
  return (
    <>
      <Content components={components} />
      {end}
      <ReadingPosition subjectId={subject.id} chapterId={chapter.id} article={articleRef} />
      {widgets.panelTabs && widgets.panelTabs.length > 0 && (
        <FloatingPanel title={widgets.panel?.title ?? 'Reference'} buttonLabel={widgets.panel?.buttonLabel ?? 'Reference'} tabs={widgets.panelTabs} />
      )}
    </>
  )
}

/** Read rule (DESIGN §5.1): the end of the chapter stays on screen for 3 s. */
const READ_AFTER_MS = 3000

function EndOfChapter({ enabled, onReached }: { enabled: boolean; onReached: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const cb = useRef(onReached)
  cb.current = onReached
  useEffect(() => {
    const el = ref.current
    if (!el || !enabled) return
    let timer = 0
    const io = new IntersectionObserver(([e]) => {
      window.clearTimeout(timer)
      if (e.isIntersecting) timer = window.setTimeout(() => cb.current(), READ_AFTER_MS)
    })
    io.observe(el)
    return () => {
      window.clearTimeout(timer)
      io.disconnect()
    }
  }, [enabled])
  // inside the article, after the last block: "the last section scrolled into view"
  return <div ref={ref} className={styles.end} aria-hidden />
}

function Check() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden>
      <path d="M3 8.5l3.2 3L13 4.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
