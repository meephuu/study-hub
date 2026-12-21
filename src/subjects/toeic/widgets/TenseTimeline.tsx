import { useState, type ReactNode } from 'react'
import { Widget } from '@/components/interactive/Widget'
import { afterBlank, tokenize } from './tokens'
import s from './widgets.module.css'

/** Where the action sits on the time line (x in the 0–400 drawing; NOW is at 250). */
type Shape =
  | { kind: 'point'; x: number; label: string }
  | { kind: 'span'; from: number; to: number; label: string }
  | { kind: 'repeat'; label: string }
  | { kind: 'result'; x: number; label: string }
  | { kind: 'before'; first: number; second: number; firstLabel: string; secondLabel: string }
  | { kind: 'future'; x: number; label: string; clause?: string }

interface Preset {
  id: string
  /** chip text: the clue words */
  chip: string
  /** `___` is the blank, `[ ]` marks the clue */
  sentence: string
  choices: string[]
  answer: number
  tense: string
  form: string
  /** Thai: why */
  why: string
  /** Thai: the trap */
  trap: string
  shape: Shape
}

const NOW = 250

const PRESETS: Preset[] = [
  {
    id: 'past',
    chip: 'last · ago · yesterday',
    sentence: 'The store ___ its second branch [last week].',
    choices: ['opens', 'has opened', 'opened', 'will open'],
    answer: 2,
    tense: 'Past simple',
    form: 'V2 (opened)',
    why: 'เกิดขึ้นและ**จบแล้ว**ณ เวลาในอดีตที่บอกชัด (last week)',
    trap: '*has opened* ✘ present perfect ใช้กับ last / ago / yesterday / in 2023 ไม่ได้',
    shape: { kind: 'point', x: 120, label: 'last week (finished)' },
  },
  {
    id: 'since',
    chip: 'since · for',
    sentence: 'Ms. Rivera ___ in the sales team [since] 2019.',
    choices: ['works', 'worked', 'has worked', 'is working'],
    answer: 2,
    tense: 'Present perfect',
    form: 'has / have + V3',
    why: 'เริ่มในอดีต (2019) แล้ว**ยังเป็นอยู่ถึงตอนนี้** เส้นยาวมาชน now',
    trap: '*worked* ✘ past simple แปลว่าจบไปแล้ว ไม่ใช้กับ since',
    shape: { kind: 'span', from: 70, to: NOW, label: '2019 → still true now' },
  },
  {
    id: 'already',
    chip: 'already · yet · recently',
    sentence: 'We have [already] ___ the invoice to the client.',
    choices: ['send', 'sent', 'sending', 'sends'],
    answer: 1,
    tense: 'Present perfect',
    form: 'has / have + V3',
    why: 'เกิดในอดีตโดย**ไม่บอกเวลา** แต่ผลยังมีอยู่ตอนนี้ (ใบแจ้งหนี้ถึงลูกค้าแล้ว)',
    trap: 'หลัง *have* ต้องเป็น **V3** (sent) ไม่ใช่ V1 หรือ V-ing',
    shape: { kind: 'result', x: 170, label: 'some time before now → result now' },
  },
  {
    id: 'routine',
    chip: 'every · usually · always',
    sentence: 'The shuttle bus ___ the hotel [every] 15 minutes.',
    choices: ['leaves', 'is leaving', 'left', 'has left'],
    answer: 0,
    tense: 'Present simple',
    form: 'V1 / V1+s',
    why: 'เกิด**ซ้ำเป็นประจำ** ทั้งอดีต ปัจจุบัน และอนาคต (ตารางเวลา นิสัย)',
    trap: 'ประธานเอกพจน์ (the bus) → เติม **s**',
    shape: { kind: 'repeat', label: 'again and again' },
  },
  {
    id: 'now',
    chip: 'now · currently',
    sentence: 'The team ___ the contract [right now].',
    choices: ['reviews', 'is reviewing', 'reviewed', 'has reviewed'],
    answer: 1,
    tense: 'Present continuous',
    form: 'is / am / are + V-ing',
    why: 'กำลังเกิด**ตอนนี้** ช่วงสั้น ๆ รอบ now',
    trap: '*reviews* ✘ present simple ใช้กับสิ่งที่ทำเป็นประจำ',
    shape: { kind: 'span', from: NOW - 22, to: NOW + 22, label: 'in progress now' },
  },
  {
    id: 'before',
    chip: 'by the time + past',
    sentence: '[By the time] the manager arrived, the meeting ___.',
    choices: ['has started', 'had started', 'starts', 'will start'],
    answer: 1,
    tense: 'Past perfect',
    form: 'had + V3',
    why: 'สองเหตุการณ์ในอดีต: ประชุมเริ่ม**ก่อน** ผู้จัดการมาถึง → อันที่เกิดก่อนใช้ had + V3',
    trap: '*has started* ✘ ทั้งเรื่องอยู่ในอดีต (arrived) จึงต้องเป็น had',
    shape: { kind: 'before', first: 90, second: 160, firstLabel: 'had started', secondLabel: 'arrived' },
  },
  {
    id: 'future',
    chip: 'next · tomorrow · soon',
    sentence: 'The new policy ___ effect [next month].',
    choices: ['takes', 'took', 'will take', 'has taken'],
    answer: 2,
    tense: 'Future',
    form: 'will + V1',
    why: 'เกิด**หลัง now** (next month)',
    trap: '*took*, *has taken* ✘ เป็นอดีต ขัดกับ next month',
    shape: { kind: 'future', x: 340, label: 'next month' },
  },
  {
    id: 'when',
    chip: 'if · when · as soon as',
    sentence: '[When] the shipment ___, we will call you.',
    choices: ['arrives', 'will arrive', 'arrived', 'is arrived'],
    answer: 0,
    tense: 'Present simple (for the future)',
    form: 'V1 / V1+s after when / if',
    why: 'เวลาจริงคือ**อนาคต** แต่หลัง *when / if / as soon as / once* ใช้ **present simple** ส่วน will อยู่ในอีกครึ่งประโยค',
    trap: '*will arrive* ✘ ห้ามใส่ will หลัง when / if · *is arrived* ✘ arrive ไม่มีกรรม จึงไม่มี passive',
    shape: { kind: 'future', x: 320, label: 'arrives (future time)', clause: 'will call' },
  },
]

/** **bold** and *italic* in the Thai notes. */
function md(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g).map((p, i) =>
    p.startsWith('**') ? <b key={i}>{p.slice(2, -2)}</b> : p.startsWith('*') ? <i key={i}>{p.slice(1, -1)}</i> : p,
  )
}

function Drawing({ shape }: { shape: Shape }) {
  const Y = 62
  return (
    <svg className={s.timeline} viewBox="0 0 400 112" role="img" aria-label={`Time line: ${'label' in shape ? shape.label : `${shape.firstLabel}, then ${shape.secondLabel}`}`}>
      <line className={s.axis} x1={14} y1={Y} x2={382} y2={Y} />
      <path className={s.axisHead} d={`M386 ${Y} l-9 -5 v10 z`} />
      <text className={s.axisText} x={14} y={Y + 26}>
        past
      </text>
      <text className={s.axisText} x={386} y={Y + 26} textAnchor="end">
        future
      </text>
      <line className={s.now} x1={NOW} y1={18} x2={NOW} y2={Y + 16} />
      <text className={s.nowText} x={NOW} y={Y + 30} textAnchor="middle">
        NOW
      </text>
      {shape.kind === 'point' && (
        <>
          <circle className={s.mark} cx={shape.x} cy={Y} r={7} />
          <text className={s.markText} x={shape.x} y={Y - 16} textAnchor="middle">
            {shape.label}
          </text>
        </>
      )}
      {shape.kind === 'span' && (
        <>
          <rect className={s.markSoft} x={shape.from} y={Y - 6} width={shape.to - shape.from} height={12} rx={6} />
          <circle className={s.mark} cx={shape.from} cy={Y} r={6} />
          <text className={s.markText} x={(shape.from + shape.to) / 2} y={Y - 16} textAnchor="middle">
            {shape.label}
          </text>
        </>
      )}
      {shape.kind === 'repeat' && (
        <>
          {[40, 85, 130, 175, 220, 280, 325, 370].map((x) => (
            <circle key={x} className={s.mark} cx={x} cy={Y} r={5} />
          ))}
          <text className={s.markText} x={200} y={Y - 16} textAnchor="middle">
            {shape.label}
          </text>
        </>
      )}
      {shape.kind === 'result' && (
        <>
          <circle className={s.mark} cx={shape.x} cy={Y} r={7} />
          <path className={s.markLine} d={`M${shape.x + 8} ${Y - 6} Q ${(shape.x + NOW) / 2} ${Y - 34} ${NOW - 6} ${Y - 8}`} />
          <path className={s.axisHead} style={{ fill: 'var(--accent)' }} d={`M${NOW - 4} ${Y - 6} l-9 -3 l4 -8 z`} />
          <text className={s.markText} x={(shape.x + NOW) / 2} y={Y - 34} textAnchor="middle">
            {shape.label}
          </text>
        </>
      )}
      {shape.kind === 'before' && (
        <>
          <circle className={s.mark} cx={shape.first} cy={Y} r={7} />
          <circle className={s.markHollow} cx={shape.second} cy={Y} r={7} />
          <text className={s.markText} x={shape.first} y={Y - 16} textAnchor="middle">
            1 · {shape.firstLabel}
          </text>
          <text className={s.markText} x={shape.second + 6} y={Y - 32} textAnchor="middle">
            2 · {shape.secondLabel}
          </text>
        </>
      )}
      {shape.kind === 'future' && (
        <>
          <circle className={s.mark} cx={shape.x} cy={Y} r={7} />
          <text className={s.markText} x={shape.x} y={Y - 16} textAnchor="middle">
            {shape.label}
          </text>
          {shape.clause && (
            <>
              <circle className={s.markHollow} cx={shape.x + 34} cy={Y} r={6} />
              <text className={s.markText} x={shape.x + 34} y={Y - 34} textAnchor="middle">
                then {shape.clause}
              </text>
            </>
          )}
        </>
      )}
    </svg>
  )
}

function Round({ p }: { p: Preset }) {
  const [pick, setPick] = useState<number | null>(null)
  const [shown, setShown] = useState(false)
  const done = pick === p.answer || shown
  const tokens = tokenize(p.sentence)
  return (
    <>
      <p className={s.sentence}>
        {tokens.map((t) =>
          t.blank ? (
            <span key={t.i}>
              <span className={`${s.blank} ${done ? s.filled : ''}`}>{done ? p.choices[p.answer] : '\u00a0'}</span>
              {afterBlank(t)}{' '}
            </span>
          ) : (
            <span key={t.i}>
              {/* consecutive marked words share one highlight */}
              <span className={t.marked ? s.hl : undefined}>{t.marked && tokens[t.i + 1]?.marked ? `${t.text} ` : t.text}</span>
              {t.marked && tokens[t.i + 1]?.marked ? '' : ' '}
            </span>
          ),
        )}
      </p>
      <div className={s.choices} role="group" aria-label="Choices">
        {p.choices.map((c, i) => (
          <button
            key={c}
            type="button"
            className={`${s.choice} ${done && i === p.answer ? s.choiceRight : ''} ${pick === i && i !== p.answer ? s.choiceWrong : ''}`}
            disabled={done}
            onClick={() => setPick(i)}
          >
            {c}
          </button>
        ))}
      </div>
      {pick !== null && !done && <p className={`${s.say} ${s.bad}`}>Not this one: look at the highlighted clue and where it sits on the line.</p>}
      <Drawing shape={p.shape} />
      {!done && (
        <div className={s.nav}>
          <span className={s.count}>Choose a verb, or</span>
          <button type="button" className={s.chip} onClick={() => setShown(true)}>
            Show answer
          </button>
        </div>
      )}
      {done && (
      <dl className={s.facts}>
        <dt>Tense</dt>
        <dd>
          <b>{p.tense}</b> · {p.form}
        </dd>
        <dt>Why</dt>
        <dd>{md(p.why)}</dd>
        <dt>Trap</dt>
        <dd>{md(p.trap)}</dd>
      </dl>
      )}
    </>
  )
}

/** Pick a clue word: the sentence, a time line of where the action sits, the tense and its trap. `only` = comma list of preset ids. */
export function TenseTimeline({ only }: { only?: string }) {
  const list = only ? PRESETS.filter((p) => only.split(',').map((x) => x.trim()).includes(p.id)) : PRESETS
  const [id, setId] = useState(list[0]?.id)
  const p = list.find((x) => x.id === id) ?? list[0]
  if (!p) return null
  return (
    <Widget title="Tense timeline" hint="Pick a clue word. See where the action sits on the line, then choose the verb.">
      <div className={s.chips} role="tablist" aria-label="Clue words">
        {list.map((x) => (
          <button key={x.id} type="button" role="tab" aria-selected={x.id === p.id} className={`${s.chip} ${x.id === p.id ? s.chipOn : ''}`} onClick={() => setId(x.id)}>
            {x.chip}
          </button>
        ))}
      </div>
      <Round key={p.id} p={p} />
    </Widget>
  )
}
