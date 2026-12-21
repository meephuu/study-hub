import { indexOf } from '@/lib/content/contentIndex'
import { useRequiredSubject } from '@/lib/content/SubjectContext'
import p from './Practice.module.css'

type LinkSection = ReturnType<typeof indexOf>['linkSections'][number]

/** A section's folded intro (a strategy block), Markdown rendered at build time, with its sources under it. */
export function SectionIntro({ section: sec, open = false }: { section: LinkSection; open?: boolean }) {
  const subject = useRequiredSubject()
  const sources = (sec.sources ?? []).map((r) => {
    const src = subject.sources.find((x) => x.id === r.ref)
    return src ? { ...src, at: r.at } : null
  })
  return (
    <details className={p.intro} open={open || undefined}>
      <summary>{sec.introTitle ?? 'How it works'}</summary>
      <div
        className={`${p.introBody} prose`}
        data-prose={subject.style?.prose}
        lang={subject.lang}
        dangerouslySetInnerHTML={{ __html: sec.introHtml ?? '' }}
      />
      {sources.some(Boolean) && (
        <p className={p.introSources}>
          Source:{' '}
          {sources.map(
            (x, i) =>
              x && (
                <span key={i}>
                  {i > 0 && ' · '}
                  {x.url ? (
                    <a href={x.url} target="_blank" rel="noopener noreferrer">
                      {x.publisher ? `${x.publisher}, ` : ''}
                      {x.title}
                    </a>
                  ) : (
                    x.title
                  )}
                  {x.at ? `, ${x.at}` : ''}
                </span>
              ),
          )}
        </p>
      )}
    </details>
  )
}
