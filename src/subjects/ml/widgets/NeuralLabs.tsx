/** Widgets for the neural network lessons (n1–n3). */
import { useEffect, useState, type PointerEvent } from 'react'
import { Slider } from '@/components/interactive/Slider'
import { ButtonRow, Controls, Readout, Widget } from '@/components/interactive/Widget'
import { fmt } from '@/lib/math'
import { cssVar, withAlpha } from '@/lib/plot'
import { mulberry32 } from '@/lib/random'
import { fires, perceptronStep, sigmoid, SmallNet, tinyPass, tinyUpdate, type Labeled, type Neuron, type Pt, type TinyNet } from './calc'
import { readDigit, SAMPLES, toCells } from './digits'
import { axes, Chips, classColor, curve, disc, Legend, paint, Say, Stage } from './kit'
import s from './ml.module.css'

/* ---------------- n1: one neuron ---------------- */

const GATES = { AND: [0, 0, 0, 1], OR: [0, 1, 1, 1], XOR: [0, 1, 1, 0] }
type Gate = keyof typeof GATES
const plus = (v: number) => `${v < 0 ? '−' : '+'} ${fmt(Math.abs(v))}`
const corners = (g: Gate): Labeled[] => GATES[g].map((c, i) => ({ x: i >> 1, y: i & 1, c }))
const GATE_BOX = { xlo: -0.5, xhi: 1.5, ylo: -0.5, yhi: 1.5, xName: 'x₁', yName: 'x₂' }

export function PerceptronLab() {
  const [gate, setGate] = useState<Gate>('AND')
  const [n, setN] = useState<Neuron>({ w1: 0, w2: 0, b: 0 })
  const [t, setT] = useState(0)
  const pts = corners(gate)
  const right = pts.filter((p) => fires(n, p) === p.c).length
  const seen = pts[(t + 3) % 4]
  const pick = (g: Gate) => (setGate(g), setN({ w1: 0, w2: 0, b: 0 }), setT(0))
  const train = (steps: number) => {
    let m = n
    for (let i = 0; i < steps; i++) m = perceptronStep(m, pts[(t + i) % 4], 0.5)
    setN(m)
    setT(t + steps)
  }
  return (
    <Widget title="One neuron, one straight line" hint="The neuron says 1 on the orange side of its line and 0 on the blue side. Set the weights yourself, or let the perceptron rule learn them.">
      <Chips label="Task" value={gate} options={(['AND', 'OR', 'XOR'] as const).map((id) => ({ id, text: id }))} onChange={pick} />
      <Controls>
        <Slider label="w₁" value={n.w1} min={-3} max={3} step={0.5} onChange={(w1) => setN({ ...n, w1 })} />
        <Slider label="w₂" value={n.w2} min={-3} max={3} step={0.5} onChange={(w2) => setN({ ...n, w2 })} />
        <Slider label="b" value={n.b} min={-3} max={3} step={0.5} onChange={(b) => setN({ ...n, b })} />
      </Controls>
      <Stage
        label={`${gate}: ${right} of 4 corners right`}
        height={270}
        draw={(g, w, h) => {
          const f = axes(g, w, h, GATE_BOX)
          const cols = [withAlpha(classColor(0), 0.15), withAlpha(classColor(1), 0.15)]
          paint(g, f, (x, y) => cols[fires(n, { x, y })], 5)
          for (const p of pts) disc(g, f.X(p.x), f.Y(p.y), 10, classColor(p.c), fires(n, p) === p.c ? undefined : cssVar('--bad'))
          return f
        }}
      />
      <Legend items={[{ color: 'var(--warn)', text: 'should be 1' }, { color: 'var(--def)', text: 'should be 0' }, { color: 'var(--bad)', text: 'red ring = wrong' }]} />
      <ButtonRow>
        <button onClick={() => train(1)}>Learn from one corner</button>
        <button onClick={() => train(40)}>40 more steps</button>
        <button onClick={() => pick(gate)}>Reset</button>
      </ButtonRow>
      <Readout>
        z = {fmt(n.w1)}x₁ {plus(n.w2)}x₂ {plus(n.b)} &nbsp;·&nbsp; right <b>{right}/4</b> &nbsp;·&nbsp; steps <b>{t}</b>
        {t > 0 && ` · last corner (${seen.x}, ${seen.y})`}
      </Readout>
      {right === 4 ? <Say tone="ok">ถูกครบทั้งสี่มุม</Say> : gate === 'XOR' && t >= 40 ? <Say tone="bad">เรียนกี่รอบก็ไม่ครบ เพราะไม่มีเส้นตรงเส้นไหนแยก XOR ได้ ต้องใช้มากกว่าหนึ่ง neuron</Say> : null}
    </Widget>
  )
}

/** XOR solved by hand: h1 = OR, h2 = NAND, output = AND of both */
export function XorLab() {
  const [p, setP] = useState<Pt>({ x: 1, y: 0 })
  const h = (q: Pt) => ({ x: q.x + q.y - 0.5 >= 0 ? 1 : 0, y: -q.x - q.y + 1.5 >= 0 ? 1 : 0 })
  const now = h(p)
  const out = now.x + now.y - 1.5 >= 0 ? 1 : 0
  const pts = corners('XOR')
  const mark = (g: CanvasRenderingContext2D, x: number, y: number, c: number, on: boolean) => {
    disc(g, x, y, 10, classColor(c))
    if (!on) return
    g.strokeStyle = cssVar('--text')
    g.lineWidth = 2.5
    g.beginPath()
    g.arc(x, y, 15, 0, 7)
    g.stroke()
  }
  return (
    <Widget title="Two hidden neurons solve XOR" hint="First plot: the inputs, cut by two lines. Second plot: the same four corners as the hidden neurons see them. Now one line is enough.">
      <Chips label="Input" value={`${p.x}${p.y}`} options={['00', '01', '10', '11'].map((id) => ({ id, text: `(${id[0]}, ${id[1]})` }))} onChange={(v) => setP({ x: +v[0], y: +v[1] })} />
      <div className={s.split}>
        <Stage
          label="Input space with the lines of h1 and h2"
          height={250}
          draw={(g, w, ht) => {
            const f = axes(g, w, ht, GATE_BOX)
            const c = withAlpha(classColor(1), 0.15)
            paint(g, f, (x, y) => (x + y >= 0.5 && x + y <= 1.5 ? c : 'transparent'), 5)
            curve(g, f, (x) => 0.5 - x, cssVar('--accent'))
            curve(g, f, (x) => 1.5 - x, cssVar('--text'), 2.4, [7, 5])
            for (const q of pts) mark(g, f.X(q.x), f.Y(q.y), q.c, q.x === p.x && q.y === p.y)
            return f
          }}
        />
        <Stage
          label="Hidden space: h1 against h2, one line separates the classes"
          height={250}
          draw={(g, w, ht) => {
            const f = axes(g, w, ht, { ...GATE_BOX, xName: 'h₁', yName: 'h₂' })
            const c = withAlpha(classColor(1), 0.15)
            paint(g, f, (x, y) => (x + y >= 1.5 ? c : 'transparent'), 5)
            curve(g, f, (x) => 1.5 - x, cssVar('--text'))
            for (const q of pts) mark(g, f.X(h(q).x), f.Y(h(q).y), q.c, q.x === p.x && q.y === p.y)
            return f
          }}
        />
      </div>
      <Legend items={[{ color: 'var(--accent)', text: 'h₁: at least one is on (OR)', line: true }, { color: 'var(--text)', text: 'h₂, dashed: not both on (NAND)', line: true }]} />
      <Readout>
        ({p.x}, {p.y}) → h₁ = <b>{now.x}</b>, h₂ = <b>{now.y}</b> → output <b>{out}</b>
      </Readout>
    </Widget>
  )
}

/* ---------------- n2: activation functions ---------------- */

const ACT = {
  relu: { text: 'ReLU', f: (z: number) => Math.max(0, z), d: (z: number) => (z > 0 ? 1 : 0), say: 'ถูกและเร็ว ความชันเป็น 1 ตลอดฝั่งบวก เป็นตัวเลือกแรกของ hidden layer แต่ฝั่งลบความชันเป็น 0' },
  sigmoid: { text: 'Sigmoid', f: sigmoid, d: (z: number) => sigmoid(z) * (1 - sigmoid(z)), say: 'ความชันสูงสุดแค่ 0.25 และเกือบ 0 ที่ปลายสองข้าง คูณกันหลายชั้นแล้วหายไป (vanishing gradient) จึงใช้เฉพาะชั้นสุดท้าย' },
  tanh: { text: 'Tanh', f: Math.tanh, d: (z: number) => 1 - Math.tanh(z) ** 2, say: 'เหมือน sigmoid แต่อยู่ระหว่าง −1 ถึง 1 ความชันสูงสุด 1 ปลายสองข้างยังแบนอยู่' },
  none: { text: 'No activation', f: (z: number) => z, d: () => 1, say: 'ไม่มีตัวงอ: กี่ชั้นก็ยุบเหลือเส้นตรงเส้นเดียว' },
}

export function ActivationLab() {
  const [id, setId] = useState<keyof typeof ACT>('relu')
  const [z, setZ] = useState(1)
  const a = ACT[id]
  return (
    <Widget title="Activation functions and their slopes" hint="The solid line is the output, the dashed line is its slope. A slope near 0 means that the neuron learns almost nothing.">
      <Chips label="Function" value={id} options={(Object.keys(ACT) as (keyof typeof ACT)[]).map((k) => ({ id: k, text: ACT[k].text }))} onChange={setId} />
      <Controls>
        <Slider label="z" value={z} min={-5} max={5} step={0.1} onChange={setZ} />
      </Controls>
      <Stage
        label={`${a.text} at z = ${z}: output ${a.f(z).toFixed(2)}, slope ${a.d(z).toFixed(2)}`}
        height={240}
        draw={(g, w, h) => {
          const f = axes(g, w, h, { xlo: -5, xhi: 5, ylo: -1.3, yhi: 2.2, xName: 'z', yName: 'output' })
          curve(g, f, a.d, cssVar('--warn'), 2, [6, 5])
          curve(g, f, a.f, cssVar('--accent'), 2.8)
          if (a.f(z) < 2.2 && a.f(z) > -1.3) disc(g, f.X(z), f.Y(a.f(z)), 6.5, cssVar('--accent'))
          disc(g, f.X(z), f.Y(a.d(z)), 5, cssVar('--warn'))
          return f
        }}
      />
      <Readout>
        output = <b>{a.f(z).toFixed(2)}</b> &nbsp;·&nbsp; slope = <b>{a.d(z).toFixed(3)}</b> &nbsp;·&nbsp; slope through 10 layers = <b>{(a.d(z) ** 10).toPrecision(2)}</b>
      </Readout>
      <Say>{a.say}</Say>
    </Widget>
  )
}

/* ---------------- n2: backpropagation, one arrow at a time ---------------- */

const START: TinyNet = { w1: 0.5, b1: 1, w2: 1.5, b2: 0 }
const [BX, BY] = [2, 5]

export function BackpropStepper() {
  const [net, setNet] = useState(START)
  const [k, setK] = useState(0)
  const [round, setRound] = useState(0)
  const g = tinyPass(net, BX, BY)
  const n = (v: number) => fmt(+v.toFixed(3))
  const steps = [
    'กด Next เพื่อเริ่ม: ไปข้างหน้าก่อน (สีน้ำเงิน) แล้วย้อนกลับ (สีส้ม)',
    `z = w₁x + b₁ = ${n(net.w1)}×${BX} + ${n(net.b1)} = ${n(g.z)}`,
    `h = ReLU(z) = max(0, ${n(g.z)}) = ${n(g.h)}`,
    `ŷ = w₂h + b₂ = ${n(net.w2)}×${n(g.h)} + ${n(net.b2)} = ${n(g.yhat)}`,
    `L = (ŷ − y)² = (${n(g.yhat)} − ${BY})² = ${n(g.loss)}`,
    `∂L/∂ŷ = 2(ŷ − y) = 2(${n(g.yhat)} − ${BY}) = ${n(g.dY)}`,
    `∂L/∂w₂ = ∂L/∂ŷ × h = ${n(g.dY)} × ${n(g.h)} = ${n(g.dW2)}   ·   ∂L/∂b₂ = ${n(g.dB2)}`,
    `∂L/∂h = ∂L/∂ŷ × w₂ = ${n(g.dY)} × ${n(net.w2)} = ${n(g.dH)}`,
    `∂L/∂z = ∂L/∂h × ReLU′(z) = ${n(g.dH)} × ${g.z > 0 ? 1 : 0} = ${n(g.dZ)}`,
    `∂L/∂w₁ = ∂L/∂z × x = ${n(g.dZ)} × ${BX} = ${n(g.dW1)}   ·   ∂L/∂b₁ = ${n(g.dB1)}`,
  ]
  const last = steps.length - 1
  // x, z, h, ŷ, L: value shown from step `v`, slope from step `d`
  const boxes = [
    { name: 'x', val: n(BX), v: 0 },
    { name: 'z', val: n(g.z), v: 1, slope: n(g.dZ), d: 8 },
    { name: 'h', val: n(g.h), v: 2, slope: n(g.dH), d: 7 },
    { name: 'ŷ', val: n(g.yhat), v: 3, slope: n(g.dY), d: 5 },
    { name: 'L', val: n(g.loss), v: 4 },
  ]
  const on = [-1, 1, 2, 3, 4, 3, -1, 2, 1, -1][k]
  const params = [
    { x: 80, name: 'w₁', b: 'b₁', w: net.w1, bv: net.b1, dw: g.dW1, db: g.dB1, d: 9, used: 1 },
    { x: 240, name: 'w₂', b: 'b₂', w: net.w2, bv: net.b2, dw: g.dW2, db: g.dB2, d: 6, used: 3 },
  ]
  return (
    <Widget title="Backpropagation, one step at a time" hint="A network with four numbers to learn. One example: x = 2, the right answer is y = 5.">
      <svg className={s.svg} viewBox="0 0 400 230" role="img" aria-label={steps[k]}>
        {boxes.map((b, i) => (
          <g key={b.name}>
            {i < 4 && <path className={k >= boxes[i + 1].v ? s.wire : `${s.wire} ${s.dim}`} d={`M${i * 80 + 66} 110 h22`} />}
            {i > 0 && i < 4 && k >= (b.d ?? 99) && (
              <path className={s.wireBack} d={`M${i * 80 + 94} 124 h-22`} />
            )}
            <rect className={`${s.box} ${on === i ? s.boxOn : ''}`} x={i * 80 + 8} y={84} width={60} height={62} rx={10} />
            <text x={i * 80 + 38} y={106} textAnchor="middle">
              {b.name}
            </text>
            <text x={i * 80 + 38} y={132} textAnchor="middle" className={s.fwd}>
              {k >= b.v ? b.val : '?'}
            </text>
            {b.d && k >= b.d && (
              <text x={i * 80 + 38} y={74} textAnchor="middle" className={s.back}>
                {b.slope}
              </text>
            )}
          </g>
        ))}
        {params.map((p) => (
          <g key={p.name}>
            <path className={s.wire} d={`M${p.x + 38} 172 V148`} strokeDasharray="3 3" />
            <rect className={`${s.box} ${k === p.d || k === p.used ? s.boxOn : ''}`} x={p.x - 26} y={172} width={128} height={50} rx={10} />
            <text x={p.x + 38} y={192} textAnchor="middle">
              {p.name} = {n(p.w)}, {p.b} = {n(p.bv)}
            </text>
            <text x={p.x + 38} y={213} textAnchor="middle" className={s.back}>
              {k >= p.d ? `${n(p.dw)} · ${n(p.db)}` : ''}
            </text>
          </g>
        ))}
        <text x={8} y={22} className={s.small}>
          blue = values going forward
        </text>
        <text x={8} y={42} className={s.back}>
          orange = slope of the loss
        </text>
      </svg>
      <Say>{steps[k]}</Say>
      <ButtonRow>
        <button onClick={() => setK(Math.max(0, k - 1))} disabled={!k}>
          Back
        </button>
        <button onClick={() => setK(k + 1)} disabled={k === last}>
          Next
        </button>
        <button onClick={() => (setNet(tinyUpdate(net, BX, BY, 0.01)), setK(4), setRound(round + 1))} disabled={k !== last}>
          Update weights (η = 0.01)
        </button>
        <button onClick={() => (setNet(START), setK(0), setRound(0))}>Reset</button>
      </ButtonRow>
      <Readout>
        updates done <b>{round}</b> &nbsp;·&nbsp; loss <b>{k >= 4 ? n(g.loss) : '?'}</b> {round > 0 && '(started at 4)'}
      </Readout>
    </Widget>
  )
}

/* ---------------- n2: a network that trains in front of you ---------------- */

const DATA: Record<string, Labeled[]> = (() => {
  const make = (seed: number, f: (x: number, y: number) => number | null) => {
    const r = mulberry32(seed)
    const out: Labeled[] = []
    while (out.length < 90) {
      const [x, y] = [r() * 2 - 1, r() * 2 - 1]
      const c = f(x, y)
      if (c !== null) out.push({ x, y, c })
    }
    return out
  }
  return {
    line: make(1, (x, y) => (Math.abs(x + y - 0.1) < 0.12 ? null : x + y > 0.1 ? 1 : 0)),
    xor: make(2, (x, y) => (Math.abs(x) < 0.08 || Math.abs(y) < 0.08 ? null : x * y > 0 ? 0 : 1)),
    ring: make(3, (x, y) => (Math.abs(Math.hypot(x, y) - 0.6) < 0.07 ? null : Math.hypot(x, y) < 0.6 ? 1 : 0)),
  }
})()

export function TinyNetLab() {
  const [data, setData] = useState('ring')
  const [hidden, setHidden] = useState(3)
  const [seed, setSeed] = useState(2)
  // the network is replaced, never edited, so React sees each change
  const [st, setSt] = useState(() => ({ net: new SmallNet(3, 2), epoch: 0 }))
  const [run, setRun] = useState(false)
  const pts = DATA[data]
  const going = run && st.epoch < 1200
  useEffect(() => {
    if (!going) return
    const t = setInterval(
      () =>
        setSt((o) => {
          const net = o.net.copy()
          for (let i = 0; i < 10; i++) net.step(pts)
          return { net, epoch: o.epoch + 10 }
        }),
      50,
    )
    return () => clearInterval(t)
  }, [going, pts])
  const reset = (h = hidden, sd = seed) => (setSt({ net: new SmallNet(h, sd), epoch: 0 }), setRun(false))
  const { net } = st
  return (
    <Widget title="Train a real network here" hint="Two inputs, one hidden layer (tanh), one output. The colour is the network’s answer everywhere. Each hidden neuron adds one bend.">
      <Chips
        label="Data"
        value={data}
        options={[
          { id: 'line', text: 'Line' },
          { id: 'xor', text: 'XOR' },
          { id: 'ring', text: 'Ring' },
        ]}
        onChange={(v) => (setData(v), reset())}
      />
      <Controls>
        <Slider label="hidden neurons" value={hidden} min={1} max={8} step={1} onChange={(v) => (setHidden(v), reset(v))} />
      </Controls>
      <Stage
        label={`Answers of a network with ${hidden} hidden neurons after ${st.epoch} epochs`}
        height={290}
        draw={(g, w, h) => {
          const f = axes(g, w, h, { xlo: -1.05, xhi: 1.05, ylo: -1.05, yhi: 1.05, equal: true, bare: true })
          const shades = Array.from({ length: 21 }, (_, i) => withAlpha(classColor(i > 10 ? 1 : 0), 0.05 + (Math.abs(i - 10) / 10) * 0.4))
          paint(g, f, (x, y) => (Math.abs(x) > 1.05 || Math.abs(y) > 1.05 ? 'transparent' : shades[Math.round(net.predict(x, y) * 20)]), 6)
          for (const p of pts) disc(g, f.X(p.x), f.Y(p.y), 4, classColor(p.c), cssVar('--surface'))
          return f
        }}
      />
      <ButtonRow>
        <button onClick={() => (st.epoch >= 1200 && reset(), setRun(!going))}>{going ? 'Pause' : st.epoch >= 1200 ? 'Train again' : 'Train'}</button>
        <button onClick={() => reset()}>Reset</button>
        <button onClick={() => (setSeed(seed + 1), reset(hidden, seed + 1))}>New random start</button>
      </ButtonRow>
      <Readout>
        epoch <b>{st.epoch}</b> &nbsp;·&nbsp; loss <b>{net.loss(pts).toFixed(3)}</b> &nbsp;·&nbsp; right <b>{(net.accuracy(pts) * 100).toFixed(0)}%</b>
      </Readout>
      {st.epoch >= 600 && net.accuracy(pts) < 0.95 && <Say tone="bad">ยังไม่พอ: ลองเพิ่ม hidden neurons หรือกดเริ่มสุ่มใหม่</Say>}
      {net.accuracy(pts) >= 0.98 && st.epoch > 0 && <Say tone="ok">แยกได้แล้วด้วย {hidden} hidden neurons ({hidden * 4 + 1} parameters)</Say>}
    </Widget>
  )
}

/* ---------------- n3: the training loop, line by line ---------------- */

const LX = [1, 2, 3]
const LY = [2, 4, 6]
const LINES = ['for epoch in range(100):', '    pred = model(x)', '    loss = loss_fn(pred, y)', '    optimizer.zero_grad()', '    loss.backward()', '    optimizer.step()']
interface Loop {
  line: number
  epoch: number
  w: number
  grad: number
  pred: number[] | null
  loss: number | null
}
const FRESH: Loop = { line: 0, epoch: 0, w: 0, grad: 0, pred: null, loss: null }
function advance(o: Loop, clear: boolean): Loop {
  const line = o.line === 5 ? 0 : o.line + 1
  const n = { ...o, line }
  if (line === 0) n.epoch++
  if (line === 1) n.pred = LX.map((x) => o.w * x)
  if (line === 2) n.loss = LY.reduce((a, y, i) => a + (o.pred![i] - y) ** 2, 0) / 3
  if (line === 3 && clear) n.grad = 0
  if (line === 4) n.grad = o.grad + (2 * LX.reduce((a, x, i) => a + (o.pred![i] - LY[i]) * x, 0)) / 3
  if (line === 5) n.w = o.w - 0.05 * o.grad
  return n
}

export function TrainingLoopStepper() {
  const [clear, setClear] = useState(1)
  const [st, setSt] = useState(FRESH)
  const say = [
    'เริ่มรอบใหม่',
    'Forward: ใช้ w ปัจจุบันทายทุกตัว',
    'วัดว่าผิดเท่าไร (MSE)',
    clear ? 'ล้าง gradient เก่าเป็น 0' : 'ลืมบรรทัดนี้! gradient เก่ายังค้างอยู่',
    clear || !st.epoch ? 'Backward: คำนวณ ∂L/∂w เก็บใน w.grad' : 'Backward: gradient ใหม่ถูกบวกทับของเก่า',
    'ก้าวลง: w ← w − 0.05 × w.grad',
  ][st.line]
  const go = (n: number) =>
    setSt((o) => {
      for (let i = 0; i < n; i++) o = advance(o, !!clear)
      return o
    })
  return (
    <Widget title="The training loop, line by line" hint="The model is just pred = w · x. The data is y = 2x, so the right answer is w = 2.">
      <Chips
        label="zero_grad"
        value={clear}
        options={[
          { id: 1, text: 'With zero_grad' },
          { id: 0, text: 'Forgot zero_grad' },
        ]}
        onChange={(v) => (setClear(v), setSt(FRESH))}
      />
      <div className={s.code}>
        {LINES.map((l, i) => (
          <div key={l} className={i === st.line ? s.lineOn : ''} style={i === 3 && !clear ? { textDecoration: 'line-through', opacity: 0.55 } : undefined}>
            {l}
          </div>
        ))}
      </div>
      <Say>{say}</Say>
      <div className={s.scroll}>
        <table className={s.table}>
          <tbody>
            <tr>
              <th>epoch</th>
              <th>w</th>
              <th>pred</th>
              <th>loss</th>
              <th>w.grad</th>
            </tr>
            <tr>
              <td>{st.epoch}</td>
              <td className={st.line === 5 ? s.on : ''}>{st.w.toFixed(3)}</td>
              <td className={st.line === 1 ? s.on : ''}>{st.pred ? st.pred.map((v) => v.toFixed(1)).join(', ') : '–'}</td>
              <td className={st.line === 2 ? s.on : ''}>{st.loss?.toFixed(3) ?? '–'}</td>
              <td className={st.line === 4 || (st.line === 3 && clear) ? s.on : ''}>{st.grad.toFixed(2)}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <ButtonRow>
        <button onClick={() => go(1)}>Next line</button>
        <button onClick={() => go(6)}>One epoch</button>
        <button onClick={() => setSt(FRESH)}>Reset</button>
      </ButtonRow>
      {st.epoch >= 5 && <Say tone={clear ? 'ok' : 'bad'}>{clear ? `w = ${st.w.toFixed(3)} เข้าใกล้ 2 แล้ว` : `w = ${st.w.toFixed(3)} แกว่งข้าม 2 ไปมาไม่ยอมนิ่ง เพราะก้าวด้วย gradient ที่สะสมมาทุกรอบ`}</Say>}
    </Widget>
  )
}

/* ---------------- n3: draw a digit ---------------- */

export function DigitLab() {
  const [strokes, setStrokes] = useState<Pt[][]>([])
  const [sample, setSample] = useState<number | null>(3)
  const cells = sample !== null ? SAMPLES[sample] : toCells(strokes)
  const empty = sample === null && !strokes.length
  const p = readDigit(cells)
  const best = p.indexOf(Math.max(...p))
  const at = (e: PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    return { x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 }
  }
  return (
    <Widget title="Draw a digit, the network reads it" hint="Draw 0–9 in the first box with a finger or the mouse. The network only sees the 8 × 8 numbers in the second box.">
      <div className={s.digit}>
        <svg
          viewBox="0 0 100 100"
          className={s.pad}
          role="img"
          aria-label="Drawing area"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId)
            const q = at(e)
            setStrokes((o) => [...(sample === null ? o : []), [q]])
            setSample(null)
          }}
          onPointerMove={(e) => {
            if (!e.buttons) return
            const q = at(e)
            setStrokes((o) => (o.length ? [...o.slice(0, -1), [...o[o.length - 1], q]] : o))
          }}
        >
          {empty || sample !== null ? (
            <text x={50} y={53} textAnchor="middle">
              Draw here
            </text>
          ) : null}
          {sample === null && strokes.map((l, i) => <polyline key={i} points={(l.length > 1 ? l : [l[0], { x: l[0].x + 0.1, y: l[0].y }]).map((q) => `${q.x},${q.y}`).join(' ')} />)}
        </svg>
        <svg viewBox="0 0 8 8" className={s.pixels} role="img" aria-label="What the network sees">
          {cells.map((v, i) => (
            <rect key={i} x={(i % 8) + 0.03} y={(i >> 3) + 0.03} width={0.94} height={0.94} fill="var(--text)" fillOpacity={0.05 + (v / 16) * 0.95} />
          ))}
        </svg>
        <div className={s.bars}>
          {p.map((v, i) => (
            <div key={i} className={`${s.bar} ${s.slim}`}>
              <span>{i}</span>
              <span className={s.track}>
                <span className={s.fill} style={{ display: 'block', width: `${empty ? 0 : v * 100}%` }} />
              </span>
              <b>{empty ? '–' : `${(v * 100).toFixed(0)}%`}</b>
            </div>
          ))}
        </div>
      </div>
      <ButtonRow>
        <button onClick={() => (setStrokes([]), setSample(null))}>Clear</button>
        <button onClick={() => setSample(((sample ?? -1) + 1) % 10)}>Next real example</button>
      </ButtonRow>
      <Readout>{empty ? 'Draw something' : (
        <>
          the network says <b>{best}</b> ({(p[best] * 100).toFixed(0)}% sure)
        </>
      )}</Readout>
    </Widget>
  )
}

