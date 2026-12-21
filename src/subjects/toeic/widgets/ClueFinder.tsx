import { useState, type ReactNode } from 'react'
import { Widget } from '@/components/interactive/Widget'
import { afterBlank, tokenize } from './tokens'
import s from './widgets.module.css'

type Topic = 'tense' | 'connector' | 'passive' | 'agreement' | 'form'

interface Item {
  /** `___` is the blank, `[ ]` marks the word(s) that decide the answer */
  sentence: string
  choices: string[]
  answer: number
  topic: Topic
  /** Thai: what the clue tells you */
  clue: string
  /** Thai: why the others are wrong */
  why: string
}

const ITEMS: Item[] = [
  {
    sentence: 'The new branch ___ its first customers [last Monday].',
    choices: ['welcomes', 'has welcomed', 'welcomed', 'will welcome'],
    answer: 2,
    topic: 'tense',
    clue: '*last Monday* = เวลาในอดีตที่จบแล้ว → **past simple**',
    why: '*has welcomed* ใช้กับ last ไม่ได้ · *welcomes*, *will welcome* ไม่ใช่อดีต',
  },
  {
    sentence: 'Mr. Patel ___ in the accounting department [since] 2019.',
    choices: ['works', 'worked', 'has worked', 'is working'],
    answer: 2,
    topic: 'tense',
    clue: '*since* = ตั้งแต่อดีตจนถึงตอนนี้ → **present perfect**',
    why: '*worked* แปลว่าจบไปแล้ว · *works*, *is working* ไม่บอกช่วงตั้งแต่ 2019',
  },
  {
    sentence: '[If] the shipment ___ before 5 P.M., we [will] send it today.',
    choices: ['arrives', 'will arrive', 'arrived', 'had arrived'],
    answer: 0,
    topic: 'tense',
    clue: '*If* + อีกครึ่งมี *will* → conditional type 1 → หลัง if ใช้ **present simple**',
    why: '*will arrive* ห้ามใช้หลัง if · *arrived* (type 2) ต้องคู่กับ would · *had arrived* (type 3) ต้องคู่กับ would have',
  },
  {
    sentence: '___ the [heavy rain], the outdoor concert went ahead as planned.',
    choices: ['Although', 'Despite', 'Because', 'Even though'],
    answer: 1,
    topic: 'connector',
    clue: 'หลังช่องว่างคือ *the heavy rain* = **คำนาม ไม่มีกริยา** → ต้องใช้ preposition',
    why: '*Although*, *Even though*, *Because* เป็น conjunction ต้องตามด้วย S + V · ความหมายก็ขัดแย้ง (ฝนตกแต่ยังจัด) จึงเป็น despite',
  },
  {
    sentence: '___ the train [was] delayed, most participants arrived on time.',
    choices: ['Despite', 'Although', 'Because of', 'In spite of'],
    answer: 1,
    topic: 'connector',
    clue: 'หลังช่องว่างมี**กริยา** *was* → เป็นประโยค (S + V) → ต้องใช้ conjunction',
    why: '*Despite*, *In spite of*, *Because of* เป็น preposition ตามด้วยคำนามเท่านั้น',
  },
  {
    sentence: 'Sales in Europe [rose]. ___, sales in Asia [fell] slightly.',
    choices: ['Therefore', 'However', 'In addition', 'For example'],
    answer: 1,
    topic: 'connector',
    clue: '*rose* ↔ *fell* = **ตรงข้ามกัน** → transition แบบขัดแย้ง',
    why: '*Therefore* = ผลลัพธ์ · *In addition* = เพิ่มไปทางเดียวกัน · *For example* = ตัวอย่าง',
  },
  {
    sentence: 'The meeting [room] ___ [every evening] [by] the night staff.',
    choices: ['cleans', 'is cleaned', 'has cleaned', 'is cleaning'],
    answer: 1,
    topic: 'passive',
    clue: '*room* ทำความสะอาดเองไม่ได้ + มี *by* (ผู้ทำ) + ไม่มีกรรมหลังช่องว่าง → **passive** · *every evening* → present',
    why: '*cleans*, *has cleaned*, *is cleaning* เป็น active = ห้องเป็นคนทำความสะอาด และต้องมีกรรม',
  },
  {
    sentence: 'All customer [complaints] ___ within 48 hours.',
    choices: ['answer', 'are answered', 'answering', 'have answered'],
    answer: 1,
    topic: 'passive',
    clue: '*complaints* ตอบใครไม่ได้ (ถูกตอบ) และหลังช่องว่างไม่มีกรรม → **passive**',
    why: '*answer*, *have answered* เป็น active ต้องมีกรรม · *answering* เป็นกริยาหลักไม่ได้',
  },
  {
    sentence: 'The [list] of approved suppliers ___ updated every quarter.',
    choices: ['is', 'are', 'were', 'have'],
    answer: 0,
    topic: 'agreement',
    clue: 'ประธานจริงคือ *list* (เอกพจน์) ไม่ใช่ *suppliers* ที่อยู่ใน *of …* → **is**',
    why: '*are*, *were* จับผิดเป็นประธานพหูพจน์ · *have updated* เป็น active และต้องใช้ has',
  },
  {
    sentence: 'The new printer is ___ [faster] than the old one.',
    choices: ['significant', 'significantly', 'significance', 'signify'],
    answer: 1,
    topic: 'form',
    clue: 'หลังช่องว่างเป็น **adjective** (*faster*) → คำที่ขยาย adjective คือ **adverb**',
    why: '*significant* (adj.) ขยาย adjective ไม่ได้ · *significance* คำนาม · *signify* กริยา',
  },
]

function md(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g).map((p, i) =>
    p.startsWith('**') ? <b key={i}>{p.slice(2, -2)}</b> : p.startsWith('*') ? <i key={i}>{p.slice(1, -1)}</i> : p,
  )
}

function Round({ item }: { item: Item }) {
  const tokens = tokenize(item.sentence)
  const [found, setFound] = useState(false)
  const [missed, setMissed] = useState<number[]>([])
  const [pick, setPick] = useState<number | null>(null)
  const done = pick === item.answer
  const tap = (i: number, marked: boolean) => {
    if (found) return
    if (marked) setFound(true)
    else if (!missed.includes(i)) setMissed([...missed, i])
  }
  return (
    <>
      <p className={s.step}>
        <span className={`${s.stepNo} ${found ? s.stepDone : ''}`}>1</span>Tap the word that decides the answer
      </p>
      <p className={s.sentence}>
        {tokens.map((t) =>
          t.blank ? (
            <span key={t.i}>
              <span className={`${s.blank} ${done ? s.filled : ''}`}>{done ? item.choices[item.answer] : '\u00a0'}</span>
              {afterBlank(t)}{' '}
            </span>
          ) : (
            <span key={t.i}>
              <button
                type="button"
                className={`${s.tok} ${found && t.marked ? s.hl : ''} ${missed.includes(t.i) && !found ? s.miss : ''}`}
                disabled={found}
                onClick={() => tap(t.i, t.marked)}
              >
                {t.text}
              </button>{' '}
            </span>
          ),
        )}
      </p>
      {!found && missed.length > 0 && (
        <p className={`${s.say} ${s.bad}`}>
          That word doesn't change the answer. {missed.length >= 2 ? 'Hint: look right next to the blank, or for a time word.' : 'Try another.'}{' '}
          {missed.length >= 3 && (
            <button type="button" className={s.chip} onClick={() => setFound(true)}>
              Show the clue
            </button>
          )}
        </p>
      )}
      {found && (
        <>
          <p className={`${s.say} ${s.ok}`}>{md(item.clue)}</p>
          <p className={s.step}>
            <span className={`${s.stepNo} ${done ? s.stepDone : ''}`}>2</span>Now choose
          </p>
          <div className={s.choices} role="group" aria-label="Choices">
            {item.choices.map((c, i) => (
              <button
                key={c}
                type="button"
                className={`${s.choice} ${done && i === item.answer ? s.choiceRight : ''} ${pick === i && i !== item.answer ? s.choiceWrong : ''}`}
                disabled={done}
                onClick={() => setPick(i)}
              >
                {c}
              </button>
            ))}
          </div>
          {pick !== null && <p className={`${s.say} ${done ? s.ok : s.bad}`}>{done ? md(item.why) : 'Not this one: read the clue again.'}</p>}
        </>
      )}
    </>
  )
}

const TOPIC_NAMES: Record<Topic, string> = { tense: 'tenses', connector: 'connectors', passive: 'passive', agreement: 'agreement', form: 'word forms' }

/** Part 5 sentences: tap the clue word first, then choose. `topic` = comma list of tense, connector, passive, agreement, form. */
export function ClueFinder({ topic }: { topic?: string }) {
  const topics = topic?.split(',').map((x) => x.trim()) as Topic[] | undefined
  const list = topics ? ITEMS.filter((x) => topics.includes(x.topic)) : ITEMS
  const [n, setN] = useState(0)
  const item = list[n]
  if (!item) return null
  const label = topics ? topics.map((t) => TOPIC_NAMES[t] ?? t).join(', ') : 'Part 5 mix'
  return (
    <Widget title={`Clue finder: ${label}`} hint="Find the clue before you look at the choices. That habit is what makes Part 5 fast.">
      <Round key={n} item={item} />
      <div className={s.nav}>
        <button type="button" className={s.chip} disabled={n === 0} onClick={() => setN(n - 1)}>
          ‹ Previous
        </button>
        <span className={s.count}>
          {n + 1} / {list.length}
        </span>
        <button type="button" className={s.chip} onClick={() => setN((n + 1) % list.length)}>
          {n + 1 === list.length ? 'Start again' : 'Next ›'}
        </button>
      </div>
    </Widget>
  )
}
