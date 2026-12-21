import { useRef, useState, type ReactNode } from 'react'
import s from './Collection.module.css'

/** A copy button for a code block (the text is read from the block, so MDX fences work too). */
function CopyButton({ get }: { get: () => string }) {
  const [done, setDone] = useState(false)
  return (
    <button
      type="button"
      className={s.copy}
      onClick={() => {
        void navigator.clipboard?.writeText(get()).then(() => {
          setDone(true)
          setTimeout(() => setDone(false), 1500)
        })
      }}
    >
      {done ? 'Copied' : 'Copy'}
    </button>
  )
}

/** `pre` for the collection's MDX: the usual code block plus a Copy button. */
export function CopyPre(props: React.HTMLAttributes<HTMLPreElement>) {
  const ref = useRef<HTMLPreElement>(null)
  return (
    <div className={s.codeWrap}>
      <pre ref={ref} {...props} />
      <CopyButton get={() => ref.current?.textContent ?? ''} />
    </div>
  )
}

/** A snippet given as a string. */
export function Snippet({ code, label }: { code: string; label?: string }) {
  return (
    <div className={s.codeWrap}>
      {label && <div className={s.codeLabel}>{label}</div>}
      <pre className={s.code}>
        <code>{code}</code>
      </pre>
      <CopyButton get={() => code} />
    </div>
  )
}

/** One collection item: name, what it's for, the live thing, and how to use it. */
export function Demo({ title, where, children, code, note }: { title: string; where?: string; children: ReactNode; code?: string; note?: ReactNode }) {
  return (
    <article className={s.demo}>
      <header className={s.demoHead}>
        <h3>{title}</h3>
        {where && <code className={s.where}>{where}</code>}
      </header>
      {note && <p className={s.note}>{note}</p>}
      <div className={s.live}>{children}</div>
      {code && <Snippet code={code} />}
    </article>
  )
}

/** A chapter component in the collection's MDX: a card whose body is chapter prose (live box + MDX snippet). */
export function Item({ title, children }: { title: string; children: ReactNode }) {
  return (
    <article className={s.demo}>
      <header className={s.demoHead}>
        <h3>{title}</h3>
      </header>
      <div className={`prose ${s.itemProse}`} data-prose="highlighter">
        {children}
      </div>
    </article>
  )
}
