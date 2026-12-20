import { useSubject } from '@/lib/content/SubjectContext'

/* Ported from exam-summary-template src/components/content/Figure.tsx. Same props (src, caption, width).
 * Changed: pictures live in each subject's `assets/` folder (any sub-folder), jpg/png/webp/svg; `src` is the
 * file name with or without extension ('lecture3-p12' or 'slides/lecture3-p12.jpg'), so old MDX keeps working.
 * Dis-Sys fix: `width` never overflows the column on phones. */

const FILES = import.meta.glob<string>('/src/subjects/*/assets/**/*.{jpg,jpeg,png,webp,svg}', {
  eager: true,
  import: 'default',
  query: '?url',
})

/** subject id → lookup name → url */
const bySubject = new Map<string, Map<string, string>>()
for (const [path, url] of Object.entries(FILES)) {
  const [, , , subject, , ...rest] = path.split('/') // '', src, subjects, <id>, assets, …
  const rel = rest.join('/')
  const base = rest[rest.length - 1]
  const m = bySubject.get(subject) ?? new Map<string, string>()
  for (const name of [rel, rel.replace(/\.\w+$/, ''), base, base.replace(/\.\w+$/, '')]) if (!m.has(name)) m.set(name, url)
  bySubject.set(subject, m)
}

export function figureUrl(subjectId: string | undefined, src: string): string | undefined {
  return subjectId ? bySubject.get(subjectId)?.get(src) : undefined
}

interface Props {
  /** file name in the subject's assets/ folder, extension optional */
  src: string
  caption?: string
  /** max width in px (default: full column) */
  width?: number
  /** alt text when the caption isn't a good description */
  alt?: string
}

export function Figure({ src, caption, width, alt }: Props) {
  const subject = useSubject()
  const url = figureUrl(subject?.id, src)
  if (!url) return <p className="small">[Missing picture: {src}]</p>
  return (
    <figure>
      <img src={url} alt={alt ?? caption ?? src} loading="lazy" style={width ? { maxWidth: `min(${width}px, 100%)` } : undefined} />
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  )
}
