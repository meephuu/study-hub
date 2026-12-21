import { useState, type ReactNode } from 'react'
import { Widget } from '@/components/interactive/Widget'
import s from './widgets.module.css'

interface Item {
  /**
   * `S:word` = head of the real subject · `V:word` = the main verb (all its words) ·
   * `{label: words}` = a phrase that adds information but is not the subject or the verb
   */
  sentence: string
  number: 'singular' | 'plural'
  /** Thai: the point of this sentence */
  note: string
  /** Thai: what to say when one of these words is tapped (lower case, no punctuation) */
  traps: Record<string, string>
}

const ITEMS: Item[] = [
  {
    sentence: 'The S:list {of-phrase: of names on the board} V:is V:updated every week.',
    number: 'singular',
    note: 'ประธานคือ *list* (เอกพจน์) จึงใช้ *is* · *names* อยู่ในวลี *of …* กริยาไม่ได้ผันตามคำนี้',
    traps: { names: '*names* อยู่ในวลี *of …* ซึ่งขยาย list อยู่ ไม่ใช่ประธาน', board: '*board* อยู่ในวลี *of … on …* ไม่ใช่ประธาน' },
  },
  {
    sentence: 'The S:employees {relative clause: who joined the company last month} V:are V:invited to a training session.',
    number: 'plural',
    note: 'วลี *who …* (relative clause) มีกริยาของตัวเอง (*joined*) แต่กริยาหลักของประโยคคือ *are invited*',
    traps: {
      joined: '*joined* เป็นกริยาของวลี *who …* (relative clause) ไม่ใช่กริยาหลัก',
      company: '*company* อยู่ในวลี *who …* ไม่ใช่ประธาน',
      month: '*month* อยู่ในวลี *who …* ไม่ใช่ประธาน',
    },
  },
  {
    sentence: 'S:One {of-phrase: of the printers on the third floor} V:needs repair.',
    number: 'singular',
    note: '*one of + พหูพจน์* → ประธานคือ *one* (เอกพจน์) จึงใช้ *needs*',
    traps: { printers: '*printers* อยู่ในวลี *of …* ประธานจริงคือคำก่อนหน้า', floor: '*floor* อยู่ในวลี *of … on …* ไม่ใช่ประธาน' },
  },
  {
    sentence: 'The S:report {V3 phrase: prepared by the finance team} V:shows a rise in costs.',
    number: 'singular',
    note: '*prepared by …* = "ที่ถูกเตรียมโดย…" เป็นวลีขยาย ไม่ใช่กริยาหลัก ประโยคยังต้องมีกริยาแท้อีกตัว: *shows*',
    traps: {
      prepared: '*prepared by …* เป็นวลีขยาย report (= which was prepared by) ไม่ใช่กริยาหลัก',
      team: '*team* อยู่ในวลี *prepared by …* ไม่ใช่ประธาน',
    },
  },
  {
    sentence: 'S:Customers {relative clause: who place an order before noon} V:receive their items the same day.',
    number: 'plural',
    note: '*place* เป็นกริยาก็จริง แต่อยู่ในวลี *who …* กริยาหลักคือ *receive* ซึ่งผันตาม *customers* (พหูพจน์)',
    traps: { place: '*place* อยู่ในวลี *who …* (relative clause) ไม่ใช่กริยาหลัก', order: '*order* อยู่ในวลี *who …* ไม่ใช่ประธาน', noon: '*noon* อยู่ในวลี *who …*' },
  },
  {
    sentence: 'The S:manager, {along with: along with her assistants,} V:is V:attending the conference.',
    number: 'singular',
    note: '*along with / as well as / together with* ไม่ทำให้ประธานเป็นพหูพจน์ ประธานยังเป็น *manager* คนเดียว จึงใช้ *is*',
    traps: { assistants: '*assistants* อยู่ในวลี *along with …* ไม่นับเป็นประธาน' },
  },
]

type Word = { text: string; role: 'S' | 'V' | 'plain'; extra?: number; i: number }
type Chunk = { label?: string; words: Word[] }

function parse(sentence: string): Chunk[] {
  const chunks: Chunk[] = []
  let i = 0
  const word = (w: string, extra?: number): Word => {
    const m = /^([SV]):(.+)$/.exec(w)
    return m ? { text: m[2], role: m[1] as 'S' | 'V', extra, i: i++ } : { text: w, role: 'plain', extra, i: i++ }
  }
  for (const part of sentence.match(/\{[^}]+\}[^\s{]*|[^\s{]+/g) ?? []) {
    const m = /^\{([^:}]+):\s*([^}]*)\}(.*)$/.exec(part)
    if (m) {
      const n = chunks.length
      chunks.push({ label: m[1], words: m[2].split(/\s+/).map((w) => word(w, n)) })
      if (m[3]) chunks.push({ words: [word(m[3])] })
    } else chunks.push({ words: [word(part)] })
  }
  return chunks
}

const bare = (w: string) => w.toLowerCase().replace(/[^a-z]/g, '')

function md(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g).map((p, i) =>
    p.startsWith('**') ? <b key={i}>{p.slice(2, -2)}</b> : p.startsWith('*') ? <i key={i}>{p.slice(1, -1)}</i> : p,
  )
}

function Round({ item }: { item: Item }) {
  const chunks = parse(item.sentence)
  const words = chunks.flatMap((c) => c.words)
  const [verb, setVerb] = useState(false)
  const [subj, setSubj] = useState(false)
  const [extras, setExtras] = useState(false)
  const [say, setSay] = useState<{ text: string; ok: boolean } | null>(null)
  const done = verb && subj
  const step = !verb ? 'verb' : !subj ? 'subject' : 'done'

  const tap = (w: Word) => {
    if (step === 'done') return
    const trap = item.traps[bare(w.text)]
    if (step === 'verb') {
      if (w.role === 'V') {
        setVerb(true)
        setSay({ text: `กริยาหลักคือ *${words.filter((x) => x.role === 'V').map((x) => x.text).join(' ')}*`, ok: true })
      } else setSay({ text: trap ?? 'ยังไม่ใช่กริยาหลัก ลองกด "Show the extras" เพื่อซ่อนวลีขยายก่อน แล้วหากริยาที่เหลือ', ok: false })
      return
    }
    if (w.role === 'S') {
      setSubj(true)
      setExtras(true)
      setSay(null)
    } else if (w.role === 'V') setSay({ text: 'นั่นคือกริยา ประธานคือคำนามที่**ทำ**กริยานี้ ซึ่งอยู่ก่อนหน้า', ok: false })
    else setSay({ text: trap ?? 'ยังไม่ใช่ ประธานคือคำนามหลักที่กริยาผันตาม (มักเป็นคำนามตัวแรก ก่อนวลีขยาย)', ok: false })
  }

  const showAll = () => {
    setVerb(true)
    setSubj(true)
    setExtras(true)
    setSay(null)
  }

  const cls = (w: Word) =>
    [s.tok, verb && w.role === 'V' ? s.verb : '', subj && w.role === 'S' ? s.subj : ''].filter(Boolean).join(' ')

  return (
    <>
      <p className={s.step}>
        <span className={`${s.stepNo} ${verb ? s.stepDone : ''}`}>1</span>Tap the main verb
        <span style={{ display: 'inline-block', width: 16 }} />
        <span className={`${s.stepNo} ${subj ? s.stepDone : ''}`}>2</span>Tap the real subject
      </p>
      <p className={s.sentence}>
        {chunks.map((c, k) => {
          const btns = c.words.map((w) => (
            <span key={w.i}>
              <button type="button" className={cls(w)} disabled={done} onClick={() => tap(w)}>
                {w.text}
              </button>{' '}
            </span>
          ))
          return c.label && extras ? (
            <span key={k} className={s.extra}>
              <span className={s.extraLabel}>{c.label}</span>
              {btns}
            </span>
          ) : (
            <span key={k}>{btns}</span>
          )
        })}
      </p>
      {say && <p className={`${s.say} ${say.ok ? s.ok : s.bad}`}>{md(say.text)}</p>}
      {done && (
        <p className={`${s.say} ${s.ok}`}>
          Subject <b>{words.find((w) => w.role === 'S')?.text.replace(/[^A-Za-z]/g, '')}</b> ({item.number}) → verb{' '}
          <b>{words.filter((w) => w.role === 'V').map((w) => w.text).join(' ')}</b>. {md(item.note)}
        </p>
      )}
      {!done && (
        <div className={s.nav}>
          <button type="button" className={s.chip} onClick={() => setExtras(!extras)}>
            {extras ? 'Hide the extras' : 'Show the extras'}
          </button>
          <button type="button" className={s.chip} onClick={showAll}>
            Show answer
          </button>
        </div>
      )}
    </>
  )
}

/** Long sentences: tap the main verb, then the real subject; the extra phrases (of …, who …, V3 phrases) go grey with a label. */
export function SentenceSplitter() {
  const [n, setN] = useState(0)
  return (
    <Widget title="Sentence splitter" hint="Long sentence? Find the main verb and its real subject. Everything else is an extra phrase you can skip.">
      <Round key={n} item={ITEMS[n]} />
      <div className={s.nav}>
        <button type="button" className={s.chip} disabled={n === 0} onClick={() => setN(n - 1)}>
          ‹ Previous
        </button>
        <span className={s.count}>
          {n + 1} / {ITEMS.length}
        </span>
        <button type="button" className={s.chip} onClick={() => setN((n + 1) % ITEMS.length)}>
          {n + 1 === ITEMS.length ? 'Start again' : 'Next ›'}
        </button>
      </div>
    </Widget>
  )
}
