/** Widgets for NumPy (p1): axis and broadcasting. */
import { useState } from 'react'
import { Readout, Widget } from '@/components/interactive/Widget'
import { broadcast } from './calc'
import { Chips, Say } from './kit'
import s from './ml.module.css'

const X = [
  [1, 2, 3],
  [4, 5, 6],
]

export function AxisLab() {
  const [axis, setAxis] = useState(0)
  const res = axis === 0 ? X[0].map((_, j) => X[0][j] + X[1][j]) : axis === 1 ? X.map((r) => r.reduce((a, b) => a + b)) : [21]
  const tone = (i: number, j: number) => (axis === 0 ? [s.rowOn, s.colOn, s.outOn][j] : axis === 1 ? [s.rowOn, s.colOn][i] : s.outOn)
  return (
    <Widget title="Sum along an axis" hint="Cells with the same colour are added together.">
      <Chips
        label="Axis"
        value={axis}
        options={[
          { id: 0, text: 'axis=0' },
          { id: 1, text: 'axis=1' },
          { id: 2, text: 'no axis' },
        ]}
        onChange={setAxis}
      />
      <div className={s.mats} style={axis === 1 ? undefined : { flexDirection: 'column' }}>
        <div className={s.grid} style={{ gridTemplateColumns: 'repeat(3, auto)' }}>
          {X.map((r, i) =>
            r.map((v, j) => (
              <span key={v} className={`${s.cell} ${tone(i, j)}`}>
                {v}
              </span>
            )),
          )}
        </div>
        <span className={s.op}>{axis === 1 ? '→' : '↓'}</span>
        <div className={s.grid} style={{ gridTemplateColumns: axis === 1 ? 'auto' : `repeat(${res.length}, auto)` }}>
          {res.map((v, k) => (
            <span key={k} className={`${s.cell} ${axis === 1 ? tone(k, 0) : tone(0, k)}`}>
              {v}
            </span>
          ))}
        </div>
      </div>
      <Readout>
        shape (2, 3) → <b>{axis === 0 ? '(3,)' : axis === 1 ? '(2,)' : 'one number'}</b> {axis < 2 && <>&nbsp;·&nbsp; the {axis === 0 ? '2' : '3'} disappeared</>}
      </Readout>
    </Widget>
  )
}

const CASES: { id: string; text: string; a: number[]; b: number[]; why: string }[] = [
  { id: 'row', text: '(3,4) + (4,)', a: [3, 4], b: [4], why: 'แถวเดียวถูกใช้ซ้ำกับทุกแถว เช่น ลบ mean ของแต่ละคอลัมน์' },
  { id: 'col', text: '(3,4) + (3,1)', a: [3, 4], b: [3, 1], why: 'คอลัมน์เดียวถูกใช้ซ้ำกับทุกคอลัมน์ เช่น หารด้วยผลรวมของแต่ละแถว' },
  { id: 'num', text: '(3,4) + number', a: [3, 4], b: [], why: 'ตัวเลขตัวเดียวถูกใช้กับทุกช่อง' },
  { id: 'bad', text: '(3,4) + (3,)', a: [3, 4], b: [3], why: 'เทียบจากขวา: 4 กับ 3 ไม่เท่ากัน และไม่มีตัวไหนเป็น 1 → error แก้ด้วย b.reshape(-1, 1)' },
  { id: 'trap', text: '(3,) + (3,1)', a: [3], b: [3, 1], why: 'ไม่ error แต่ได้ตาราง 3×3! กับดักคลาสสิกตอนคำนวณ y − ŷ เช็ก shape ก่อนเสมอ' },
]
const text = (sh: number[]) => (sh.length ? `(${sh.join(', ')}${sh.length === 1 ? ',' : ''})` : 'number')

function Blocks({ shape, out, tone }: { shape: number[]; out: number[]; tone: string }) {
  const [R, C] = out
  const c = shape.at(-1) ?? 1
  const r = shape.at(-2) ?? 1
  return (
    <div className={s.mat}>
      <span className={s.matName}>{text(shape)}</span>
      <div className={s.grid} style={{ gridTemplateColumns: `repeat(${C}, 26px)` }}>
        {Array.from({ length: R * C }, (_, k) => {
          const real = Math.floor(k / C) < r && k % C < c
          return <span key={k} className={`${s.cell} ${tone} ${real ? '' : s.ghost}`} style={{ minWidth: 0, height: 26 }} />
        })}
      </div>
    </div>
  )
}

export function BroadcastLab() {
  const [id, setId] = useState('row')
  const k = CASES.find((c) => c.id === id)!
  const out = broadcast(k.a, k.b)
  const size = out ?? [3, 4]
  const pad = (v: number[]) => [v.at(-2) ?? '–', v.at(-1) ?? '–']
  const [pa, pb] = [pad(k.a), pad(k.b)]
  return (
    <Widget title="Broadcasting" hint="Solid cells are real, faded cells are copies NumPy makes for you.">
      <Chips label="Shapes" value={id} options={CASES} onChange={setId} />
      <div className={s.mats}>
        <Blocks shape={k.a} out={size} tone={s.rowOn} />
        <span className={s.op}>+</span>
        {out ? <Blocks shape={k.b} out={size} tone={s.colOn} /> : <Blocks shape={k.b} out={[1, 3]} tone={s.colOn} />}
        <span className={s.op}>=</span>
        {out ? <Blocks shape={out} out={out} tone={s.outOn} /> : <b>✘</b>}
      </div>
      <div className={s.scroll}>
        <table className={s.table}>
          <tbody>
            <tr>
              <td>a</td>
              {pa.map((v, i) => (
                <td key={i}>{v}</td>
              ))}
            </tr>
            <tr>
              <td>b</td>
              {pb.map((v, i) => (
                <td key={i}>{v}</td>
              ))}
            </tr>
            <tr>
              <td>result</td>
              {[0, 1].map((i) => (
                <td key={i} className={s.on}>
                  {out ? out[i] : pa[i] === pb[i] || pb[i] === '–' ? '' : '✘'}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
      <Say tone={out ? (k.id === 'trap' ? 'bad' : 'ok') : 'bad'}>{k.why}</Say>
    </Widget>
  )
}
