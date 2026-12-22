/** Widgets for linear regression, gradient descent and logistic regression (c1–c3). */
import { useEffect, useMemo, useState } from 'react'
import { Slider } from '@/components/interactive/Slider'
import { ButtonRow, Controls, Readout, Widget } from '@/components/interactive/Widget'
import { fmt } from '@/lib/math'
import { cssVar, withAlpha } from '@/lib/plot'
import { mulberry32 } from '@/lib/random'
import { bce, fitLine, gaussian, gradLine, mseLine, sigmoid, softmax, type Pt } from './calc'
import { axes, Chips, curve, disc, paint, Say, seg, Stage } from './kit'
import s from './ml.module.css'

/** the made-up study data of lesson 0 */
const STUDY: Pt[] = [
  { x: 1, y: 52 },
  { x: 2, y: 58 },
  { x: 3, y: 71 },
  { x: 4, y: 79 },
]

/* ---------------- c1: fit a line by hand ---------------- */

export function LineFitLab() {
  const [w, setW] = useState(4)
  const [b, setB] = useState(50)
  const [best] = useState(() => fitLine(STUDY))
  const mse = mseLine(STUDY, w, b)
  const low = mseLine(STUDY, ...best)
  return (
    <Widget title="Fit the line yourself" hint="Each square is one squared error. Move w and b until the squares are as small as you can make them, then check with Best line.">
      <Controls>
        <Slider label="w (slope)" value={w} min={0} max={16} step={0.1} onChange={setW} />
        <Slider label="b (start)" value={b} min={30} max={65} step={0.5} onChange={setB} />
      </Controls>
      <Stage
        label={`Four points and the line y = ${fmt(w)}x + ${fmt(b)}, MSE ${fmt(mse)}`}
        height={320}
        draw={(g, W, h) => {
          const f = axes(g, W, h, { xlo: 0, xhi: 5, ylo: 40, yhi: 95, xName: 'hours', yName: 'score' })
          for (const p of STUDY) {
            const y = w * p.x + b
            const side = Math.abs(f.Y(y) - f.Y(p.y))
            g.fillStyle = withAlpha(cssVar('--warn'), 0.18)
            g.fillRect(f.X(p.x), Math.min(f.Y(y), f.Y(p.y)), side, side)
            g.strokeStyle = cssVar('--warn')
            g.lineWidth = 1.6
            seg(g, f.X(p.x), f.Y(y), f.X(p.x), f.Y(p.y))
          }
          curve(g, f, (x) => w * x + b, cssVar('--accent'))
          for (const p of STUDY) disc(g, f.X(p.x), f.Y(p.y), 6, cssVar('--def'))
          return f
        }}
      />
      <ButtonRow>
        <button onClick={() => (setW(best[0]), setB(best[1]))}>Best line</button>
        <button onClick={() => (setW(0), setB(65))}>Always guess the mean</button>
      </ButtonRow>
      <Readout>
        MSE = <b>{mse.toFixed(2)}</b> &nbsp;·&nbsp; lowest possible = <b>{low.toFixed(2)}</b>
      </Readout>
      {mse < low * 1.15 && <Say tone="ok">เยี่ยม! แทบขยับให้ดีกว่านี้ไม่ได้แล้ว</Say>}
    </Widget>
  )
}

/* ---------------- c2: gradient descent on one weight ---------------- */

const HILLS = {
  bowl: { f: (w: number) => (w - 3) ** 2 + 1, d: (w: number) => 2 * (w - 3) },
  bumpy: {
    f: (w: number) => 0.05 * ((w - 3) ** 4 - 8 * (w - 3) ** 2 + 3 * (w - 3)) + 4,
    d: (w: number) => 0.05 * (4 * (w - 3) ** 3 - 16 * (w - 3) + 3),
  },
}

export function GradientDescentLab() {
  const [kind, setKind] = useState<'bowl' | 'bumpy'>('bowl')
  const [lr, setLr] = useState(0.1)
  const [path, setPath] = useState([-0.5])
  const [run, setRun] = useState(false)
  const { f: L, d } = HILLS[kind]
  const w = path[path.length - 1]
  const gone = Math.abs(w - 3) > 12
  const flat = Math.abs(d(w)) < 0.02
  const step = () => setPath((p) => [...p, p[p.length - 1] - lr * d(p[p.length - 1])])
  const going = run && !gone && !flat && path.length < 80
  useEffect(() => {
    if (!going) return
    const t = setInterval(() => setPath((p) => [...p, p[p.length - 1] - lr * d(p[p.length - 1])]), 220)
    return () => clearInterval(t)
  }, [going, lr, d])
  const reset = (at = -0.5) => (setRun(false), setPath([at]))
  return (
    <Widget title="Walk down the loss" hint="The ball only feels the slope under it. Pick a learning rate, then Step or Run. Tap the plot to start somewhere else.">
      <Chips
        label="Loss shape"
        value={kind}
        options={[
          { id: 'bowl', text: 'Simple bowl' },
          { id: 'bumpy', text: 'Two valleys' },
        ]}
        onChange={(v) => (setKind(v), reset())}
      />
      <Controls>
        <Slider label="learning rate η" value={lr} min={0.01} max={1.1} step={0.01} onChange={setLr} />
      </Controls>
      <Stage
        label={`Loss curve, weight ${fmt(w)} after ${path.length - 1} steps`}
        onPoint={(x) => reset(Math.max(-1, Math.min(7, x)))}
        draw={(g, W, h) => {
          const f = axes(g, W, h, { xlo: -1.2, xhi: 7.2, ylo: 0, yhi: 18, xName: 'weight w', yName: 'loss' })
          curve(g, f, L, cssVar('--accent'))
          g.save()
          g.beginPath()
          g.rect(f.left, 0, f.right - f.left, h)
          g.clip()
          g.strokeStyle = withAlpha(cssVar('--warn'), 0.7)
          g.lineWidth = 1.5
          path.forEach((p, i) => {
            if (i) seg(g, f.X(path[i - 1]), f.Y(L(path[i - 1])), f.X(p), f.Y(L(p)))
          })
          path.forEach((p) => disc(g, f.X(p), f.Y(L(p)), 3.2, cssVar('--warn')))
          disc(g, f.X(w), f.Y(L(w)), 8, cssVar('--warn'), cssVar('--surface'))
          g.restore()
          return f
        }}
      />
      <ButtonRow>
        <button onClick={step} disabled={gone}>
          Step
        </button>
        <button onClick={() => setRun(!going)} disabled={gone}>
          {going ? 'Pause' : 'Run'}
        </button>
        <button onClick={() => reset()}>Reset</button>
        <button onClick={() => (reset(), setLr(0.02))}>Too small</button>
        <button onClick={() => (reset(), setLr(1.05))}>Too big</button>
      </ButtonRow>
      <Readout>
        step <b>{path.length - 1}</b> &nbsp;·&nbsp; w = <b>{gone ? 'off the chart' : w.toFixed(2)}</b> &nbsp;·&nbsp; slope = <b>{gone ? '–' : d(w).toFixed(2)}</b> &nbsp;·&nbsp; loss = <b>{gone ? '–' : L(w).toFixed(2)}</b>
      </Readout>
      {gone ? (
        <Say tone="bad">กระโดดข้ามก้นหลุมไกลขึ้นทุกก้าวจนหลุดออกไป (diverge) ต้องลด learning rate</Say>
      ) : flat ? (
        <Say tone={kind === 'bumpy' && w > 3 ? 'bad' : 'ok'}>{kind === 'bumpy' && w > 3 ? 'หยุดในหลุมที่ตื้นกว่า (local minimum) เพราะตรงนี้พื้นราบแล้ว ลองแตะเริ่มจากฝั่งซ้าย' : `ถึงก้นหลุมใน ${path.length - 1} ก้าว`}</Say>
      ) : null}
    </Widget>
  )
}

/* ---------------- c2: batch, mini-batch, one example ---------------- */

const CLOUD: Pt[] = (() => {
  const n = gaussian(7)
  return Array.from({ length: 40 }, (_, i) => {
    const x = -2 + (4 * i) / 39
    return { x, y: 1.5 * x + 0.5 + 0.7 * n() }
  })
})()

export function DescentPathLab() {
  const [size, setSize] = useState(40)
  const [path, setPath] = useState<[number, number][]>([[-1, -1.6]])
  const [run, setRun] = useState(false)
  const best = useMemo(() => fitLine(CLOUD), [])
  const [w, b] = path[path.length - 1]
  const seen = (path.length - 1) * size
  const going = run && path.length <= 60
  useEffect(() => {
    if (!going) return
    const t = setInterval(
      () =>
        setPath((p) => {
          const [pw, pb] = p[p.length - 1]
          const r = mulberry32(p.length * 97 + size)
          const batch = size === 40 ? CLOUD : Array.from({ length: size }, () => CLOUD[Math.floor(r() * 40)])
          const [gw, gb] = gradLine(batch, pw, pb)
          return [...p, [pw - 0.08 * gw, pb - 0.08 * gb]]
        }),
      110,
    )
    return () => clearInterval(t)
  }, [going, size])
  return (
    <Widget title="Batch, mini-batch or one example?" hint="Map: the loss seen from above, strong colour is low, the ring is the best line. Dots: the data and the line the model has now. All use learning rate 0.08.">
      <Chips
        label="Examples per step"
        value={size}
        options={[
          { id: 40, text: 'All 40 (batch)' },
          { id: 8, text: '8 (mini-batch)' },
          { id: 1, text: '1 (stochastic)' },
        ]}
        onChange={(v) => (setSize(v), setRun(false), setPath([[-1, -1.6]]))}
      />
      <div className={s.split}>
        <Stage
          label={`Path of ${path.length - 1} steps over the loss map`}
          height={250}
          draw={(g, W, h) => {
            const f = axes(g, W, h, { xlo: -1.6, xhi: 3.6, ylo: -2.4, yhi: 2.8, xName: 'w', yName: 'b' })
            const c = cssVar('--accent')
            paint(g, f, (x, y) => withAlpha(c, 0.5 * Math.exp(-Math.floor(mseLine(CLOUD, x, y) * 1.5) / 4) + 0.02), 5)
            g.strokeStyle = cssVar('--warn')
            g.lineWidth = 1.8
            path.forEach((p, i) => i && seg(g, f.X(path[i - 1][0]), f.Y(path[i - 1][1]), f.X(p[0]), f.Y(p[1])))
            g.strokeStyle = cssVar('--text')
            g.beginPath()
            g.arc(f.X(best[0]), f.Y(best[1]), 7, 0, 7)
            g.stroke()
            disc(g, f.X(w), f.Y(b), 5, cssVar('--warn'))
            return f
          }}
        />
        <Stage
          label={`Line y = ${fmt(w)}x + ${fmt(b)} through 40 points`}
          height={250}
          draw={(g, W, h) => {
            const f = axes(g, W, h, { xlo: -2.3, xhi: 2.3, ylo: -5, yhi: 5, xName: 'x', yName: 'y' })
            for (const p of CLOUD) disc(g, f.X(p.x), f.Y(p.y), 3, withAlpha(cssVar('--def'), 0.7))
            curve(g, f, (x) => w * x + b, cssVar('--warn'))
            return f
          }}
        />
      </div>
      <ButtonRow>
        <button onClick={() => (path.length > 60 && setPath([[-1, -1.6]]), setRun(!going))}>{going ? 'Pause' : path.length > 60 ? 'Run again' : 'Run'}</button>
        <button onClick={() => (setRun(false), setPath([[-1, -1.6]]))}>Reset</button>
      </ButtonRow>
      <Readout>
        steps <b>{path.length - 1}</b> &nbsp;·&nbsp; examples read <b>{seen}</b> &nbsp;·&nbsp; loss <b>{mseLine(CLOUD, w, b).toFixed(2)}</b> (best {mseLine(CLOUD, ...best).toFixed(2)})
      </Readout>
      <Say>{size === 40 ? 'เส้นทางเรียบ แต่ทุกก้าวต้องอ่านข้อมูลครบ 40 ตัว' : size === 8 ? 'ส่ายนิดหน่อย แต่อ่านข้อมูลน้อยลง 5 เท่าต่อก้าว ในทางปฏิบัติใช้แบบนี้' : 'ส่ายมากและไม่หยุดนิ่ง แต่แต่ละก้าวถูกที่สุด'}</Say>
    </Widget>
  )
}

/* ---------------- c3: sigmoid ---------------- */

const EXAM: Pt[] = [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5].map((x, i) => ({ x, y: [0, 0, 0, 0, 1, 0, 1, 1, 1, 1][i] }))

export function SigmoidLab() {
  const [w, setW] = useState(1)
  const [b, setB] = useState(-1)
  const p = (x: number) => sigmoid(w * x + b)
  const loss = EXAM.reduce((a, e) => a + bce(e.y, p(e.x)), 0) / EXAM.length
  const right = EXAM.filter((e) => (p(e.x) >= 0.5 ? 1 : 0) === e.y).length
  const edge = w ? -b / w : NaN
  return (
    <Widget title="From a line to a probability" hint="Dots: 0 = failed, 1 = passed. w makes the S steeper, b slides it. Lower the loss as much as you can.">
      <Controls>
        <Slider label="w" value={w} min={-2} max={8} step={0.1} onChange={setW} />
        <Slider label="b" value={b} min={-20} max={5} step={0.1} onChange={setB} />
      </Controls>
      <Stage
        label={`Sigmoid curve, boundary at ${fmt(edge)} hours`}
        draw={(g, W, h) => {
          const f = axes(g, W, h, { xlo: 0, xhi: 5.5, ylo: -0.08, yhi: 1.08, xName: 'hours studied', yName: 'P(pass)' })
          if (edge > 0 && edge < 5.5) {
            const [l, r] = w > 0 ? ['--def-soft', '--warn-soft'] : ['--warn-soft', '--def-soft']
            g.globalAlpha = 0.6
            g.fillStyle = cssVar(l)
            g.fillRect(f.left, f.top, f.X(edge) - f.left, f.bottom - f.top)
            g.fillStyle = cssVar(r)
            g.fillRect(f.X(edge), f.top, f.right - f.X(edge), f.bottom - f.top)
            g.globalAlpha = 1
            g.setLineDash([5, 4])
            g.strokeStyle = cssVar('--text')
            seg(g, f.X(edge), f.top, f.X(edge), f.bottom)
            g.setLineDash([])
          }
          for (const e of EXAM) {
            g.strokeStyle = withAlpha(cssVar('--muted'), 0.6)
            g.lineWidth = 1.2
            seg(g, f.X(e.x), f.Y(e.y), f.X(e.x), f.Y(p(e.x)))
          }
          curve(g, f, p, cssVar('--accent'))
          for (const e of EXAM) disc(g, f.X(e.x), f.Y(e.y), 6, cssVar(e.y ? '--warn' : '--def'))
          return f
        }}
      />
      <ButtonRow>
        <button onClick={() => (setW(1), setB(-1))}>Start</button>
        <button onClick={() => (setW(2.6), setB(-7.2))}>Good fit</button>
        <button onClick={() => (setW(-1), setB(3))}>Backwards</button>
      </ButtonRow>
      <Readout>
        loss = <b>{loss.toFixed(3)}</b> &nbsp;·&nbsp; correct <b>{right}/10</b> &nbsp;·&nbsp; boundary at <b>{Number.isFinite(edge) ? `${edge.toFixed(2)} h` : '–'}</b>
      </Readout>
    </Widget>
  )
}

/* ---------------- c3: cross-entropy ---------------- */

export function CrossEntropyLab() {
  const [y, setY] = useState(1)
  const [p, setP] = useState(0.7)
  const v = bce(y, p)
  return (
    <Widget title="How much does a wrong answer cost?" hint="Choose the true answer, then move the probability the model gives to class 1.">
      <Chips
        label="True answer"
        value={y}
        options={[
          { id: 1, text: 'Truth: 1' },
          { id: 0, text: 'Truth: 0' },
        ]}
        onChange={setY}
      />
      <Controls>
        <Slider label="model says P(class 1)" value={p} min={0.01} max={0.99} step={0.01} onChange={setP} />
      </Controls>
      <Stage
        label={`Cross-entropy ${v.toFixed(2)} at probability ${p}`}
        height={220}
        draw={(g, W, h) => {
          const f = axes(g, W, h, { xlo: 0, xhi: 1, ylo: 0, yhi: 5, xName: 'P(class 1)', yName: 'loss' })
          curve(g, f, (x) => bce(y, Math.max(0.001, Math.min(0.999, x))), cssVar('--accent'))
          disc(g, f.X(p), f.Y(v), 7, cssVar('--warn'))
          return f
        }}
      />
      <Readout>
        loss = −ln({(y ? p : 1 - p).toFixed(2)}) = <b>{v.toFixed(2)}</b>
      </Readout>
      <Say tone={v < 0.25 ? 'ok' : v > 1.6 ? 'bad' : undefined}>{v < 0.25 ? 'มั่นใจและถูก: แทบไม่โดนปรับ' : v > 1.6 ? 'มั่นใจแต่ผิด: โดนปรับหนักมาก และยิ่งมั่นใจยิ่งหนัก' : 'ลังเล: โดนปรับปานกลาง'}</Say>
    </Widget>
  )
}

/* ---------------- c3: softmax ---------------- */

export function SoftmaxLab() {
  const [z, setZ] = useState([2, 1, 0])
  const p = softmax(z)
  const names = ['cat', 'dog', 'bird']
  return (
    <Widget title="Softmax: scores to probabilities" hint="Raise one score: its bar grows and the others must shrink, because the total is always 100%.">
      <Controls>
        {names.map((n, i) => (
          <Slider key={n} label={`score ${n}`} value={z[i]} min={-3} max={5} step={0.1} onChange={(v) => setZ(z.map((o, k) => (k === i ? v : o)))} />
        ))}
      </Controls>
      <div className={s.bars}>
        {names.map((n, i) => (
          <div key={n} className={s.bar}>
            <span>{n}</span>
            <span className={s.track}>
              <span className={s.fill} style={{ display: 'block', width: `${p[i] * 100}%` }} />
            </span>
            <b>{(p[i] * 100).toFixed(1)}%</b>
          </div>
        ))}
      </div>
      <ButtonRow>
        <button onClick={() => setZ([2, 1, 0])}>2, 1, 0</button>
        <button onClick={() => setZ(z.map((v) => Math.min(5, v + 1)))}>Add 1 to all</button>
        <button onClick={() => setZ([1, 1, 1])}>All equal</button>
      </ButtonRow>
    </Widget>
  )
}

