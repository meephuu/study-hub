/** Widgets for the math refresh (m1–m3). */
import { useState } from 'react'
import { Slider } from '@/components/interactive/Slider'
import { ButtonRow, Controls, Readout, Widget } from '@/components/interactive/Widget'
import { fmt } from '@/lib/math'
import { cssVar, withAlpha } from '@/lib/plot'
import { dot, matMul, norm, type Matrix } from './calc'
import { arrow, axes, Chips, curve, disc, label, Legend, Say, seg, Stage } from './kit'
import s from './ml.module.css'

type V = [number, number]
const snap = (v: number, step = 0.5) => Math.round(v / step) * step
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

/* ---------------- m1: dot product ---------------- */

export function DotProductLab() {
  const [a, setA] = useState<V>([3, 4])
  const [b, setB] = useState<V>([4, 1])
  const [held, setHeld] = useState<'a' | 'b'>('a')
  const d = dot(a, b)
  const size = norm(a) * norm(b)
  const cos = size ? d / size : 0
  const k = norm(b) ? d / dot(b, b) : 0
  const put = (x: number, y: number, phase: 'down' | 'move') => {
    const p: V = [clamp(snap(x), -5, 5), clamp(snap(y), -5, 5)]
    let who = held
    if (phase === 'down') {
      who = Math.hypot(x - a[0], y - a[1]) <= Math.hypot(x - b[0], y - b[1]) ? 'a' : 'b'
      setHeld(who)
    }
    ;(who === 'a' ? setA : setB)(p)
  }
  return (
    <Widget title="Dot product" hint="Drag the tip of either arrow. The dashed line drops a onto b: the thick part is how much of a points along b.">
      <Stage
        label={`Vectors a = (${a}) and b = (${b}), dot product ${fmt(d)}`}
        height={320}
        drag
        onPoint={put}
        draw={(g, w, h) => {
          const f = axes(g, w, h, { xlo: -5, xhi: 5, ylo: -5, yhi: 5, equal: true })
          const p: V = [b[0] * k, b[1] * k]
          g.strokeStyle = withAlpha(cssVar('--accent'), 0.55)
          g.lineWidth = 9
          g.lineCap = 'round'
          seg(g, f.X(0), f.Y(0), f.X(p[0]), f.Y(p[1]))
          g.lineCap = 'butt'
          g.lineWidth = 1.4
          g.setLineDash([5, 4])
          g.strokeStyle = cssVar('--muted')
          seg(g, f.X(a[0]), f.Y(a[1]), f.X(p[0]), f.Y(p[1]))
          g.setLineDash([])
          for (const [v, n, c] of [
            [b, 'b', '--warn'],
            [a, 'a', '--def'],
          ] as const) {
            arrow(g, f.X(0), f.Y(0), f.X(v[0]), f.Y(v[1]), cssVar(c), 3)
            g.textAlign = 'center'
            label(g, n, f.X(v[0]) + (v[0] < 0 ? -12 : 12), f.Y(v[1]) - 8, cssVar(c), true)
          }
          return f
        }}
      />
      <ButtonRow>
        <button onClick={() => (setA([2, 1]), setB([4, 2]))}>Same direction</button>
        <button onClick={() => (setA([-1, 4]), setB([4, 1]))}>Perpendicular</button>
        <button onClick={() => (setA([-3, -1.5]), setB([4, 2]))}>Opposite</button>
      </ButtonRow>
      <Readout>
        a · b = ({fmt(a[0])})({fmt(b[0])}) + ({fmt(a[1])})({fmt(b[1])}) = <b>{fmt(d)}</b> &nbsp;·&nbsp; cos θ = <b>{fmt(cos)}</b> &nbsp;·&nbsp; θ = <b>{size ? fmt((Math.acos(clamp(cos, -1, 1)) * 180) / Math.PI) : '–'}°</b>
      </Readout>
      <Say>{Math.abs(d) < 1e-9 ? 'ตั้งฉากกัน: ไม่มีส่วนที่ไปทางเดียวกันเลย' : d > 0 ? 'ค่าบวก: ชี้ไปทางเดียวกัน ยิ่งมากยิ่งไปด้วยกัน' : 'ค่าลบ: ชี้ไปคนละทาง'}</Say>
    </Widget>
  )
}

/* ---------------- m1: matrix multiplication, cell by cell ---------------- */

const PAIRS: { id: string; text: string; A: Matrix; B: Matrix }[] = [
  { id: 'a', text: '2×3 · 3×2', A: [[1, 0, 2], [3, 1, 0]], B: [[2, 1], [0, 4], [1, 3]] },
  { id: 'v', text: '3×2 · 2×1 (vector)', A: [[1, 2], [0, 3], [4, 1]], B: [[2], [5]] },
  { id: 'x', text: '2×3 · 2×3', A: [[1, 0, 2], [3, 1, 0]], B: [[2, 1, 0], [0, 4, 1]] },
]

function Mat({ name, m, tone, pick }: { name: string; m: Matrix; tone: (i: number, j: number) => string; pick?: (i: number, j: number) => void }) {
  return (
    <div className={s.mat}>
      <span className={s.matName}>
        {name} · {m.length}×{m[0].length}
      </span>
      <div className={s.grid} style={{ gridTemplateColumns: `repeat(${m[0].length}, auto)` }}>
        {m.map((r, i) =>
          r.map((v, j) =>
            pick ? (
              <button key={`${i}-${j}`} type="button" className={`${s.cell} ${tone(i, j)}`} onClick={() => pick(i, j)} aria-label={`Row ${i + 1}, column ${j + 1}`}>
                {fmt(v)}
              </button>
            ) : (
              <span key={`${i}-${j}`} className={`${s.cell} ${tone(i, j)}`}>
                {fmt(v)}
              </span>
            ),
          ),
        )}
      </div>
    </div>
  )
}

export function MatMulStepper() {
  const [id, setId] = useState('a')
  const [at, setAt] = useState(0)
  const { A, B } = PAIRS.find((p) => p.id === id)!
  const C = matMul(A, B)
  const cols = B[0].length
  const [i, j] = [Math.floor(at / cols), at % cols]
  return (
    <Widget title="Matrix multiplication, one cell at a time" hint="Tap a cell of C (or Next). It is the dot product of the blue row of A and the orange column of B.">
      <Chips label="Sizes" value={id} options={PAIRS} onChange={(v) => (setId(v), setAt(0))} />
      <div className={s.mats}>
        <Mat name="A" m={A} tone={(r) => (C && r === i ? s.rowOn : '')} />
        <span className={s.op}>×</span>
        <Mat name="B" m={B} tone={(_, c) => (C && c === j ? s.colOn : '')} />
        <span className={s.op}>=</span>
        {C ? <Mat name="C" m={C} tone={(r, c) => (r === i && c === j ? s.outOn : r * cols + c > at ? s.hidden : '')} pick={(r, c) => setAt(r * cols + c)} /> : <b>✘</b>}
      </div>
      {C ? (
        <>
          <Readout>
            C[{i + 1},{j + 1}] = {A[i].map((v, k) => `${v}×${B[k][j]}`).join(' + ')} = <b>{C[i][j]}</b>
          </Readout>
          <ButtonRow>
            <button disabled={at === 0} onClick={() => setAt(at - 1)}>
              Back
            </button>
            <button disabled={at === C.length * cols - 1} onClick={() => setAt(at + 1)}>
              Next
            </button>
          </ButtonRow>
        </>
      ) : (
        <Say tone="bad">
          คูณไม่ได้: แถวของ A มี {A[0].length} ตัว แต่คอลัมน์ของ B มี {B.length} ตัว จับคู่กันไม่ครบ (ตัวเลขด้านในต้องเท่ากัน)
        </Say>
      )}
    </Widget>
  )
}

/* ---------------- m1: a matrix moves space ---------------- */

export function MatrixTransform() {
  const [m, setM] = useState<[number, number, number, number]>([1, 0.5, 0, 1])
  const [a, b, c, d] = m
  const T = (x: number, y: number): V => [a * x + b * y, c * x + d * y]
  const det = a * d - b * c
  const set = (i: number) => (v: number) => setM(m.map((o, k) => (k === i ? v : o)) as typeof m)
  const r = Math.SQRT1_2
  return (
    <Widget title="A matrix moves space" hint="Grey: the original grid. Colour: where W sends it. The two arrows land on the columns of W.">
      <Controls>
        <Slider label="W₁₁" value={a} min={-2} max={2} step={0.1} onChange={set(0)} />
        <Slider label="W₁₂" value={b} min={-2} max={2} step={0.1} onChange={set(1)} />
        <Slider label="W₂₁" value={c} min={-2} max={2} step={0.1} onChange={set(2)} />
        <Slider label="W₂₂" value={d} min={-2} max={2} step={0.1} onChange={set(3)} />
      </Controls>
      <ButtonRow>
        <button onClick={() => setM([1, 0, 0, 1])}>No change</button>
        <button onClick={() => setM([2, 0, 0, 0.5])}>Stretch</button>
        <button onClick={() => setM([r, -r, r, r])}>Rotate 45°</button>
        <button onClick={() => setM([1, 1, 0, 1])}>Slant</button>
        <button onClick={() => setM([1, 1, 0.5, 0.5])}>Flatten</button>
      </ButtonRow>
      <Stage
        label="Grid before and after the matrix"
        height={300}
        draw={(g, w, h) => {
          const f = axes(g, w, h, { xlo: -3, xhi: 3, ylo: -3, yhi: 3, equal: true })
          g.save()
          g.beginPath()
          g.rect(f.left, f.top, f.right - f.left, f.bottom - f.top)
          g.clip()
          g.strokeStyle = withAlpha(cssVar('--accent'), 0.55)
          g.lineWidth = 1.2
          const line = (p: V, q: V) => seg(g, f.X(p[0]), f.Y(p[1]), f.X(q[0]), f.Y(q[1]))
          for (let t = -4; t <= 4; t++) {
            line(T(t, -4), T(t, 4))
            line(T(-4, t), T(4, t))
          }
          g.fillStyle = withAlpha(cssVar('--accent'), 0.22)
          g.beginPath()
          for (const p of [T(0, 0), T(1, 0), T(1, 1), T(0, 1)]) g.lineTo(f.X(p[0]), f.Y(p[1]))
          g.fill()
          g.restore()
          arrow(g, f.X(0), f.Y(0), f.X(a), f.Y(c), cssVar('--def'), 3)
          arrow(g, f.X(0), f.Y(0), f.X(b), f.Y(d), cssVar('--warn'), 3)
          return f
        }}
      />
      <Readout>
        (1, 0) → <b>({fmt(a)}, {fmt(c)})</b> &nbsp;·&nbsp; (0, 1) → <b>({fmt(b)}, {fmt(d)})</b>
      </Readout>
      {Math.abs(det) < 0.02 && <Say tone="bad">ทั้งระนาบถูกบีบเหลือเส้นเดียว ข้อมูลบางส่วนหายไป และย้อนกลับไม่ได้</Say>}
    </Widget>
  )
}

/* ---------------- m2: slope ---------------- */

const CURVES = [
  { id: 'sq', text: 'x²', f: (x: number) => x * x, d: (x: number) => 2 * x, ylo: -1, yhi: 9 },
  { id: 'cu', text: 'x³ − 3x', f: (x: number) => x ** 3 - 3 * x, d: (x: number) => 3 * x * x - 3, ylo: -6, yhi: 6 },
  { id: 'exp', text: 'eˣ', f: Math.exp, d: Math.exp, ylo: -1, yhi: 9 },
]

export function SlopeLab() {
  const [id, setId] = useState('sq')
  const [x0, setX] = useState(1)
  const [h, setH] = useState(1.5)
  const c = CURVES.find((q) => q.id === id)!
  const sec = (c.f(x0 + h) - c.f(x0)) / h
  const real = c.d(x0)
  return (
    <Widget title="Derivative = slope at one point" hint="Shrink h: the orange line through two points turns into the slope at x. Tap the curve to move x.">
      <Chips label="Function" value={id} options={CURVES} onChange={setId} />
      <Controls>
        <Slider label="x" value={x0} min={-2} max={2} step={0.1} onChange={setX} />
        <Slider label="h" value={h} min={0.01} max={1.5} step={0.01} onChange={setH} />
      </Controls>
      <Stage
        label={`Curve ${c.text} with a line of slope ${fmt(sec)}`}
        onPoint={(x) => setX(clamp(snap(x, 0.1), -2, 2))}
        draw={(g, w, hh) => {
          const f = axes(g, w, hh, { xlo: -3, xhi: 3.6, ylo: c.ylo, yhi: c.yhi })
          curve(g, f, c.f, cssVar('--accent'))
          curve(g, f, (x) => c.f(x0) + sec * (x - x0), cssVar('--warn'), 1.8, [6, 4])
          disc(g, f.X(x0 + h), f.Y(c.f(x0 + h)), 5, cssVar('--warn'))
          disc(g, f.X(x0), f.Y(c.f(x0)), 6, cssVar('--def'))
          return f
        }}
      />
      <Readout>
        (f(x+h) − f(x)) / h = <b>{sec.toFixed(3)}</b> &nbsp;·&nbsp; f′(x) = <b>{real.toFixed(3)}</b>
      </Readout>
      <Say>{Math.abs(real) < 0.05 ? 'ความชันเกือบ 0: พื้นราบ ตรงนี้อาจเป็นจุดต่ำสุดหรือสูงสุด' : real > 0 ? 'ความชันเป็นบวก: เพิ่ม x แล้วค่าเพิ่ม ถ้าอยากให้ค่าลดลงต้องลด x' : 'ความชันเป็นลบ: เพิ่ม x แล้วค่าลด ถ้าอยากให้ค่าลดลงต้องเพิ่ม x'}</Say>
    </Widget>
  )
}

/* ---------------- m2: gradient on a contour map ---------------- */

export function GradientField() {
  const [p, setP] = useState<V>([2, 1])
  const f0 = (x: number, y: number) => x * x + 3 * y * y
  const gr: V = [2 * p[0], 6 * p[1]]
  const gl = norm(gr)
  return (
    <Widget title="The gradient points uphill" hint="A map of f(x, y) = x² + 3y² seen from above: every ring has one height, the centre is the bottom. Tap anywhere.">
      <Stage
        label={`Contour map with the gradient at (${fmt(p[0])}, ${fmt(p[1])})`}
        height={300}
        onPoint={(x, y) => setP([clamp(snap(x, 0.25), -3, 3), clamp(snap(y, 0.25), -2, 2)])}
        draw={(g, w, h) => {
          const f = axes(g, w, h, { xlo: -3, xhi: 3, ylo: -2.2, yhi: 2.2, equal: true })
          const k = f.X(1) - f.X(0)
          g.save()
          g.beginPath()
          g.rect(f.left, f.top, f.right - f.left, f.bottom - f.top)
          g.clip()
          for (const lv of [24, 18, 13, 9, 6, 3.5, 1.5, 0.4]) {
            g.beginPath()
            g.ellipse(f.X(0), f.Y(0), Math.sqrt(lv) * k, Math.sqrt(lv / 3) * k, 0, 0, 2 * Math.PI)
            g.fillStyle = withAlpha(cssVar('--accent'), 0.07)
            g.fill()
            g.strokeStyle = withAlpha(cssVar('--accent'), 0.6)
            g.lineWidth = 1.2
            g.stroke()
          }
          g.restore()
          if (gl > 0) {
            const u = 1.1 / gl
            arrow(g, f.X(p[0]), f.Y(p[1]), f.X(p[0] + gr[0] * u), f.Y(p[1] + gr[1] * u), cssVar('--warn'), 3)
            arrow(g, f.X(p[0]), f.Y(p[1]), f.X(p[0] - gr[0] * u), f.Y(p[1] - gr[1] * u), cssVar('--ex'), 3)
          }
          disc(g, f.X(p[0]), f.Y(p[1]), 6, cssVar('--text'))
          return f
        }}
      />
      <Legend items={[{ color: 'var(--warn)', text: '∇f: steepest way up', line: true }, { color: 'var(--ex)', text: '−∇f: steepest way down', line: true }]} />
      <Readout>
        f = <b>{fmt(f0(...p))}</b> &nbsp;·&nbsp; ∂f/∂x = 2x = <b>{fmt(gr[0])}</b> &nbsp;·&nbsp; ∂f/∂y = 6y = <b>{fmt(gr[1])}</b>
      </Readout>
    </Widget>
  )
}

/* ---------------- m2: chain rule as a machine line ---------------- */

export function ChainRuleGraph() {
  const [x, setX] = useState(1)
  const u = 3 * x + 1
  const y = u * u
  const boxes = [
    { x: 6, name: 'x', v: x },
    { x: 158, name: 'u = 3x + 1', v: u },
    { x: 310, name: 'y = u²', v: y },
  ]
  return (
    <Widget title="Chain rule: multiply the slopes along the way" hint="Blue goes forward (values). Orange goes back (slopes). Move x and watch both.">
      <Controls>
        <Slider label="x" value={x} min={-2} max={2} step={0.25} onChange={setX} />
      </Controls>
      <svg className={s.svg} viewBox="0 0 400 132" role="img" aria-label={`x = ${x}, u = ${u}, y = ${y}, dy/dx = ${6 * u}`}>
        {[0, 1].map((k) => (
          <g key={k}>
            <path className={s.wire} d={`M${92 + k * 152} 48 h56`} />
            <path className={s.tri} d={`M${156 + k * 152} 48 l-9 -4.5 v9 z`} />
            <path className={s.wireBack} d={`M${156 + k * 152} 78 h-56`} />
            <path d={`M${92 + k * 152} 78 l9 -4.5 v9 z`} fill="var(--warn)" />
            <text x={124 + k * 152} y={100} textAnchor="middle" className={s.back}>
              ×{fmt(k ? 2 * u : 3)}
            </text>
            <text x={124 + k * 152} y={117} textAnchor="middle" className={s.small}>
              {k ? 'dy/du = 2u' : 'du/dx = 3'}
            </text>
          </g>
        ))}
        {boxes.map((b) => (
          <g key={b.name}>
            <rect className={s.box} x={b.x} y={28} width={84} height={62} rx={10} />
            <text x={b.x + 42} y={51} textAnchor="middle">
              {b.name}
            </text>
            <text x={b.x + 42} y={76} textAnchor="middle" className={s.fwd}>
              {fmt(b.v)}
            </text>
          </g>
        ))}
      </svg>
      <Readout>
        dy/dx = dy/du × du/dx = {fmt(2 * u)} × 3 = <b>{fmt(6 * u)}</b>
      </Readout>
    </Widget>
  )
}

/* ---------------- m3: Bayes with 1,000 e-mails ---------------- */

export function BayesGrid() {
  const [prior, setPrior] = useState(20)
  const [hit, setHit] = useState(60)
  const [fa, setFa] = useState(5)
  const spam = prior * 10
  const tp = Math.round((spam * hit) / 100)
  const fp = Math.round(((1000 - spam) * fa) / 100)
  const post = tp + fp ? tp / (tp + fp) : NaN
  return (
    <Widget title="Bayes with 1,000 e-mails" hint="Every dot is one e-mail. Filled dots contain the word “free”. Among the filled ones, how many are spam?">
      <Controls>
        <Slider label="spam %" value={prior} min={1} max={60} step={1} onChange={setPrior} />
        <Slider label="“free” in spam %" value={hit} min={0} max={100} step={5} onChange={setHit} />
        <Slider label="“free” in normal mail %" value={fa} min={0} max={50} step={1} onChange={setFa} />
      </Controls>
      <Stage
        label={`${tp} spam and ${fp} normal e-mails contain the word`}
        height={230}
        draw={(g, w, h) => {
          g.clearRect(0, 0, w, h)
          const cols = w > 480 ? 50 : 40
          const rows = 1000 / cols
          const step = Math.min(w / cols, h / rows)
          const x0 = (w - step * cols) / 2
          for (let i = 0; i < 1000; i++) {
            const isSpam = i < spam
            const on = isSpam ? i < tp : i >= 1000 - fp
            const c = cssVar(isSpam ? '--warn' : '--def')
            disc(g, x0 + ((i % cols) + 0.5) * step, (Math.floor(i / cols) + 0.5) * step, step * (on ? 0.4 : 0.26), on ? c : withAlpha(c, 0.22))
          }
        }}
      />
      <Legend items={[{ color: 'var(--warn)', text: `spam: ${spam}, with the word ${tp}` }, { color: 'var(--def)', text: `normal: ${1000 - spam}, with the word ${fp}` }]} />
      <Readout>
        P(spam | “free”) = {tp} / ({tp} + {fp}) = <b>{Number.isNaN(post) ? '–' : `${(post * 100).toFixed(1)}%`}</b>
      </Readout>
      <ButtonRow>
        <button onClick={() => (setPrior(20), setHit(60), setFa(5))}>Lesson example</button>
        <button onClick={() => (setPrior(1), setHit(90), setFa(10))}>Rare spam</button>
      </ButtonRow>
    </Widget>
  )
}

/* ---------------- m3: normal curve ---------------- */

export function NormalLab() {
  const [mu, setMu] = useState(0)
  const [sd, setSd] = useState(1)
  const [k, setK] = useState(1)
  const pdf = (x: number) => Math.exp(-(((x - mu) / sd) ** 2) / 2) / (sd * Math.sqrt(2 * Math.PI))
  const share = { 1: '68.3%', 2: '95.4%', 3: '99.7%' }[k as 1 | 2 | 3]
  return (
    <Widget title="Mean and standard deviation" hint="μ slides the bell, σ makes it wide or narrow. The shaded area is within k·σ of the mean.">
      <Controls>
        <Slider label="mean μ" value={mu} min={-3} max={3} step={0.1} onChange={setMu} />
        <Slider label="standard deviation σ" value={sd} min={0.5} max={2.5} step={0.1} onChange={setSd} />
      </Controls>
      <Chips label="Shaded range" value={k} options={[1, 2, 3].map((v) => ({ id: v, text: `μ ± ${v}σ` }))} onChange={setK} />
      <Stage
        label={`Normal curve with mean ${mu} and standard deviation ${sd}`}
        height={240}
        draw={(g, w, h) => {
          const f = axes(g, w, h, { xlo: -8, xhi: 8, ylo: 0, yhi: 0.85 })
          g.fillStyle = withAlpha(cssVar('--accent'), 0.25)
          g.beginPath()
          g.moveTo(f.X(Math.max(-8, mu - k * sd)), f.Y(0))
          for (let i = 0; i <= 120; i++) {
            const x = clamp(mu - k * sd + (2 * k * sd * i) / 120, -8, 8)
            g.lineTo(f.X(x), f.Y(pdf(x)))
          }
          g.lineTo(f.X(Math.min(8, mu + k * sd)), f.Y(0))
          g.fill()
          curve(g, f, pdf, cssVar('--accent'))
          return f
        }}
      />
      <Readout>
        From <b>{fmt(mu - k * sd)}</b> to <b>{fmt(mu + k * sd)}</b>: about <b>{share}</b> of the data
      </Readout>
    </Widget>
  )
}
