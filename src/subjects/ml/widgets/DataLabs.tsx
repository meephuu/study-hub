/** Widgets for the data and text lessons (d1, t1). */
import { useMemo, useState } from 'react'
import { Slider } from '@/components/interactive/Slider'
import { ButtonRow, Controls, Readout, Widget } from '@/components/interactive/Widget'
import { fmt } from '@/lib/math'
import { cssVar, withAlpha } from '@/lib/plot'
import { cosine, gaussian, nearest, tfIdf, vote, words, type Labeled, type Pt } from './calc'
import { arrow, axes, Chips, classColor, disc, label, Legend, paint, Say, seg, Stage } from './kit'
import s from './ml.module.css'

/* ---------------- d1: scaling ---------------- */

/** made-up customers: x = age in years, y = salary in baht; younger people buy (class 1) */
const PEOPLE: Labeled[] = (() => {
  const g = gaussian(17)
  return Array.from({ length: 44 }, (_, i) => {
    const c = i % 2
    return { x: Math.max(20, Math.min(62, (c ? 30 : 50) + 5.5 * g())), y: Math.max(16000, Math.min(94000, 55000 + 19000 * g())), c }
  })
})()
const std = (v: number[]) => {
  const m = v.reduce((a, b) => a + b, 0) / v.length
  return Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / v.length)
}
const SCALES = {
  none: { text: 'No scaling', sx: 1, sy: 1 },
  std: { text: 'Standardize', sx: 1 / std(PEOPLE.map((p) => p.x)), sy: 1 / std(PEOPLE.map((p) => p.y)) },
}

export function ScalingLab() {
  const [how, setHow] = useState<keyof typeof SCALES>('none')
  const [q, setQ] = useState<Pt>({ x: 32, y: 56000 })
  const { sx, sy } = SCALES[how]
  const near = nearest(PEOPLE, q, 5, sx, sy)
  const c = vote(PEOPLE, near)
  const right = PEOPLE.filter((p, i) => {
    const rest = PEOPLE.filter((_, k) => k !== i)
    return vote(rest, nearest(rest, p, 5, sx, sy)) === p.c
  }).length
  return (
    <Widget title="Who is really close?" hint="k-NN with k = 5. Lines go to the five people the computer calls nearest. Switch the scaling, and tap to move the new customer.">
      <Chips label="Scaling" value={how} options={(['none', 'std'] as const).map((id) => ({ id, text: SCALES[id].text }))} onChange={setHow} />
      <Stage
        label={`Five nearest people, answer: ${c ? 'buys' : 'does not buy'}`}
        height={300}
        onPoint={(x, y) => setQ({ x, y: y * 1000 })}
        draw={(g, w, h) => {
          const f = axes(g, w, h, { xlo: 18, xhi: 64, ylo: 10, yhi: 100, xName: 'age (years)', yName: 'salary (thousand baht)' })
          const cols = [withAlpha(classColor(0), 0.13), withAlpha(classColor(1), 0.13)]
          paint(g, f, (x, y) => cols[vote(PEOPLE, nearest(PEOPLE, { x, y: y * 1000 }, 5, sx, sy))], 8)
          g.strokeStyle = cssVar('--text')
          g.lineWidth = 1.2
          for (const i of near) seg(g, f.X(q.x), f.Y(q.y / 1000), f.X(PEOPLE[i].x), f.Y(PEOPLE[i].y / 1000))
          for (const p of PEOPLE) disc(g, f.X(p.x), f.Y(p.y / 1000), 5, classColor(p.c))
          disc(g, f.X(q.x), f.Y(q.y / 1000), 8, classColor(c), cssVar('--text'))
          return f
        }}
      />
      <Legend items={[{ color: 'var(--warn)', text: 'buys' }, { color: 'var(--def)', text: 'does not buy' }]} />
      <Readout>
        new customer → <b>{c ? 'buys' : 'does not buy'}</b> &nbsp;·&nbsp; right when each person is tested on the others: <b>{right} / {PEOPLE.length}</b>
      </Readout>
      <Say tone={how === 'none' ? 'bad' : 'ok'}>{how === 'none' ? 'ห่างกัน 1,000 บาท นับไกลกว่าห่างกัน 40 ปี อายุจึงแทบไม่มีผล เพื่อนบ้านเลยอยู่ในแถบเงินเดือนเดียวกันหมด' : 'ทั้งสองแกนมีน้ำหนักเท่ากัน เพื่อนบ้านจึงใกล้จริงทั้งอายุและเงินเดือน'}</Say>
    </Widget>
  )
}

/* ---------------- t1: tokenizer ---------------- */

const TEXTS = {
  th: 'แมวตากลมนั่งตากลมที่ระเบียง',
  en: "I don't like slow trains, but I love train stations!",
}
function cut(text: string, how: string): string[] {
  if (how === 'space') return text.split(/\s+/).filter(Boolean)
  if (how === 'char') return Array.from(text)
  const Seg = (Intl as { Segmenter?: typeof Intl.Segmenter }).Segmenter
  if (!Seg) return words(text)
  return [...new Seg('th', { granularity: 'word' }).segment(text)].map((x) => x.segment).filter((x) => x.trim())
}

export function TokenizerLab() {
  const [text, setText] = useState(TEXTS.th)
  const [how, setHow] = useState('space')
  const tok = cut(text, how)
  return (
    <Widget title="Cut text into tokens" hint="Type anything, Thai or English, and compare three ways to cut it. The word cutter is the one built into your browser.">
      <textarea className={s.input} rows={2} value={text} maxLength={240} onChange={(e) => setText(e.target.value)} aria-label="Text to cut" />
      <ButtonRow>
        <button onClick={() => setText(TEXTS.th)}>Thai example</button>
        <button onClick={() => setText(TEXTS.en)}>English example</button>
      </ButtonRow>
      <Chips
        label="Method"
        value={how}
        options={[
          { id: 'space', text: 'At spaces' },
          { id: 'word', text: 'Words (dictionary)' },
          { id: 'char', text: 'Characters' },
        ]}
        onChange={setHow}
      />
      <div className={s.tokens}>
        {tok.map((t, i) => (
          <span key={i} className={s.token}>
            {t}
          </span>
        ))}
      </div>
      <Readout>
        tokens <b>{tok.length}</b> &nbsp;·&nbsp; different tokens <b>{new Set(tok).size}</b>
      </Readout>
    </Widget>
  )
}

/* ---------------- t1: TF-IDF ---------------- */

const DOCS = ['the cat sat on the mat', 'the dog sat on the log', 'the stock market fell']

export function TfIdfLab() {
  const [docs, setDocs] = useState(DOCS)
  const [mode, setMode] = useState<'counts' | 'tfidf'>('counts')
  const t = useMemo(() => tfIdf(docs), [docs])
  const M = t[mode]
  const top = Math.max(...M.flat(), 1e-9)
  const pairs = [
    [0, 1],
    [0, 2],
    [1, 2],
  ]
  return (
    <Widget title="Texts become rows of numbers" hint="Each row is one text, each column one word. Edit the texts. TF-IDF turns down words that appear everywhere.">
      {docs.map((d, i) => (
        <input key={i} className={s.input} style={{ marginBottom: 6 }} value={d} maxLength={60} aria-label={`Text ${i + 1}`} onChange={(e) => setDocs(docs.map((o, k) => (k === i ? e.target.value : o)))} />
      ))}
      <Chips
        label="Numbers"
        value={mode}
        options={[
          { id: 'counts', text: 'Counts (bag of words)' },
          { id: 'tfidf', text: 'TF-IDF' },
        ]}
        onChange={setMode}
      />
      <div className={s.scroll}>
        <table className={s.table}>
          <thead>
            <tr>
              <th>text</th>
              {t.vocab.map((w) => (
                <th key={w}>{w}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {M.map((r, i) => (
              <tr key={i}>
                <td>{i + 1}</td>
                {r.map((v, j) => (
                  <td key={j} style={{ background: v ? `color-mix(in srgb, var(--accent) ${Math.round((v / top) * 45)}%, transparent)` : undefined }}>
                    {mode === 'counts' ? v : v.toFixed(2)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Readout>
        similarity (cosine): {pairs.map(([a, b]) => `texts ${a + 1} & ${b + 1} = ${cosine(M[a], M[b]).toFixed(2)}`).join(' · ')}
      </Readout>
      <ButtonRow>
        <button onClick={() => setDocs(DOCS)}>Reset texts</button>
      </ButtonRow>
    </Widget>
  )
}

/* ---------------- t1: embeddings ---------------- */

/** placed by hand to show the idea; real embeddings have hundreds of dimensions and are learned */
const WORDS: Record<string, [number, number]> = {
  man: [1, 1],
  woman: [1, 2.4],
  king: [4.2, 1.2],
  queen: [4.2, 2.6],
  boy: [0.3, 0.7],
  girl: [0.3, 2.1],
  cat: [2, 5.4],
  dog: [2.7, 5.1],
  rabbit: [1.5, 4.8],
  Bangkok: [6.2, 4.6],
  Tokyo: [6.9, 4.9],
  Paris: [6.6, 5.5],
}

export function EmbeddingMap() {
  const [pick, setPick] = useState('king')
  const [sum, setSum] = useState(false)
  const dist = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1])
  const others = Object.keys(WORDS).filter((w) => w !== pick)
  const close = others.sort((a, b) => dist(WORDS[a], WORDS[pick]) - dist(WORDS[b], WORDS[pick])).slice(0, 2)
  const [k, m, w] = [WORDS.king, WORDS.man, WORDS.woman]
  const end: [number, number] = [k[0] - m[0] + w[0], k[1] - m[1] + w[1]]
  return (
    <Widget title="Words as places on a map" hint="Tap a word to see its nearest neighbours. This map is drawn by hand to show the idea: real ones are learned and have hundreds of directions.">
      <Stage
        label={sum ? 'king minus man plus woman lands on queen' : `${pick} is closest to ${close.join(' and ')}`}
        height={320}
        onPoint={(x, y) => {
          const near = Object.keys(WORDS).sort((a, b) => dist(WORDS[a], [x, y]) - dist(WORDS[b], [x, y]))[0]
          setPick(near)
          setSum(false)
        }}
        draw={(g, W, h) => {
          const f = axes(g, W, h, { xlo: -0.4, xhi: 7.8, ylo: 0, yhi: 6.2, bare: true })
          if (sum) {
            arrow(g, f.X(m[0]), f.Y(m[1]), f.X(w[0]), f.Y(w[1]), cssVar('--def'))
            arrow(g, f.X(k[0]), f.Y(k[1]), f.X(end[0]), f.Y(end[1]), cssVar('--warn'))
          } else {
            g.strokeStyle = cssVar('--accent')
            g.lineWidth = 2
            for (const c of close) seg(g, f.X(WORDS[pick][0]), f.Y(WORDS[pick][1]), f.X(WORDS[c][0]), f.Y(WORDS[c][1]))
          }
          g.textAlign = 'center'
          for (const [name, [x, y]] of Object.entries(WORDS)) {
            const on = sum ? ['king', 'man', 'woman', 'queen'].includes(name) : name === pick || close.includes(name)
            disc(g, f.X(x), f.Y(y), on ? 6 : 4, on ? cssVar('--accent') : cssVar('--muted'))
            label(g, name, f.X(x), f.Y(y) + 17, cssVar('--text'), on)
          }
          return f
        }}
      />
      <ButtonRow>
        <button onClick={() => setSum(!sum)}>{sum ? 'Back to neighbours' : 'king − man + woman'}</button>
      </ButtonRow>
      <Readout>
        {sum ? (
          <>
            king − man + woman = ({fmt(end[0])}, {fmt(end[1])}) → <b>queen</b>
          </>
        ) : (
          <>
            <b>{pick}</b> is closest to <b>{close.join(', ')}</b>
          </>
        )}
      </Readout>
    </Widget>
  )
}

/* ---------------- t1: guess the next word ---------------- */

const STORY = 'the cat sat on the mat . the cat saw a dog . the dog sat on the log . a cat ran to the dog . the dog ran to the cat .'.split(' ')

export function NextWordLab() {
  const [temp, setTemp] = useState(1)
  const [text, setText] = useState(['the'])
  const last = text[text.length - 1]
  const count = new Map<string, number>()
  STORY.forEach((w, i) => {
    if (w === last && STORY[i + 1]) count.set(STORY[i + 1], (count.get(STORY[i + 1]) ?? 0) + 1)
  })
  const opts = [...count].sort((a, b) => b[1] - a[1])
  const total = opts.reduce((a, [, n]) => a + n ** (1 / temp), 0)
  const p = opts.map(([w, n]) => ({ w, p: n ** (1 / temp) / total }))
  const roll = () => {
    let r = Math.random()
    for (const o of p) if ((r -= o.p) <= 0) return o.w
    return p[0].w
  }
  return (
    <Widget title="A tiny language model" hint="It counted which word follows which in five short sentences, nothing more. Press Add a word: it rolls the dice with the chances shown.">
      <div className={s.tokens}>
        {text.map((t, i) => (
          <span key={i} className={s.token}>
            {t}
          </span>
        ))}
      </div>
      <Controls>
        <Slider label="temperature" value={temp} min={0.2} max={3} step={0.1} onChange={setTemp} />
      </Controls>
      <div className={s.bars}>
        {p.map((o) => (
          <div key={o.w} className={s.bar}>
            <span>{o.w}</span>
            <span className={s.track}>
              <span className={s.fill} style={{ display: 'block', width: `${o.p * 100}%` }} />
            </span>
            <b>{(o.p * 100).toFixed(0)}%</b>
          </div>
        ))}
      </div>
      <ButtonRow>
        <button onClick={() => setText([...text, roll()].slice(-24))}>Add a word</button>
        <button onClick={() => setText(['the'])}>Start again</button>
      </ButtonRow>
      <Readout>
        P(next word | “<b>{last}</b>”)
      </Readout>
    </Widget>
  )
}
