/** Widgets for overfitting, evaluation and the classic models (c4–c6). */
import { useEffect, useMemo, useState } from 'react'
import { Slider } from '@/components/interactive/Slider'
import { ButtonRow, Controls, Readout, Widget } from '@/components/interactive/Widget'
import { fmt } from '@/lib/math'
import { cssVar, withAlpha } from '@/lib/plot'
import { mulberry32 } from '@/lib/random'
import { assign, auc, confusion, gaussian, growTree, inertia, margin, metrics, moveCenters, nearest, polyAt, polyFit, polyMse, rocPoints, sigmoid, spread, treePredict, vote, type Labeled, type Pt, type TreeNode } from './calc'
import { arrow, axes, Chips, classColor, curve, disc, Legend, paint, Say, seg, Stage } from './kit'
import s from './ml.module.css'

const pc = (v: number) => (Number.isNaN(v) ? '–' : `${(v * 100).toFixed(0)}%`)

/* ---------------- c4: polynomial degree and regularization ---------------- */

const truth = (x: number) => Math.sin(2.6 * x)
function sample(n: number, seed: number): Pt[] {
  const g = gaussian(seed)
  return Array.from({ length: n }, (_, i) => {
    const x = -0.97 + (1.94 * (i + 0.5)) / n
    return { x, y: truth(x) + 0.28 * g() }
  })
}
const FEW = sample(12, 21)
const MANY = sample(80, 22)
const VALID = sample(40, 23)
const LAMBDAS = [0, 1e-4, 1e-3, 1e-2, 0.1, 1]

export function PolyFitLab() {
  const [deg, setDeg] = useState(1)
  const [li, setLi] = useState(0)
  const [many, setMany] = useState(0)
  const train = many ? MANY : FEW
  const lambda = LAMBDAS[li]
  const errs = useMemo(
    () =>
      Array.from({ length: 11 }, (_, i) => {
        const c = polyFit(train, i + 1, lambda)
        return [polyMse(c, train), polyMse(c, VALID)]
      }),
    [train, lambda],
  )
  const c = polyFit(train, deg, lambda)
  const [tr, va] = errs[deg - 1]
  const low = Math.min(...errs.map((e) => e[1]))
  return (
    <Widget title="Too simple, just right, too clever" hint="The degree is how bendy the curve may be. Blue points are for training. Orange points are new data the model never saw.">
      <Controls>
        <Slider label="degree" value={deg} min={1} max={11} step={1} onChange={setDeg} />
        <Slider label="regularization level" value={li} min={0} max={5} step={1} onChange={setLi} />
      </Controls>
      <Chips
        label="Training data"
        value={many}
        options={[
          { id: 0, text: '12 training points' },
          { id: 1, text: '80 training points' },
        ]}
        onChange={setMany}
      />
      <div className={s.split}>
        <Stage
          label={`Curve of degree ${deg} through the training points`}
          height={250}
          draw={(g, w, h) => {
            const f = axes(g, w, h, { xlo: -1.05, xhi: 1.05, ylo: -2, yhi: 2, xName: 'x', yName: 'y' })
            for (const p of VALID) disc(g, f.X(p.x), f.Y(p.y), 2.6, withAlpha(cssVar('--warn'), 0.55))
            curve(g, f, (x) => polyAt(c, x), cssVar('--accent'))
            for (const p of train) disc(g, f.X(p.x), f.Y(p.y), many ? 3 : 5, cssVar('--def'))
            return f
          }}
        />
        <Stage
          label={`Error by degree: training ${tr.toFixed(3)}, new data ${va.toFixed(3)}`}
          height={250}
          draw={(g, w, h) => {
            const f = axes(g, w, h, { xlo: 0.5, xhi: 11.5, ylo: 0, yhi: 0.5, xName: 'degree', yName: 'error (MSE)' })
            for (const [k, col] of [
              [0, '--def'],
              [1, '--warn'],
            ] as const) {
              g.strokeStyle = cssVar(col)
              g.lineWidth = 2.2
              g.save()
              g.beginPath()
              g.rect(f.left, f.top, f.right - f.left, f.bottom - f.top)
              g.clip()
              g.beginPath()
              errs.forEach((e, i) => g.lineTo(f.X(i + 1), f.Y(Math.min(e[k], 5))))
              g.stroke()
              g.restore()
              if (errs[deg - 1][k] < 0.5) disc(g, f.X(deg), f.Y(errs[deg - 1][k]), 5, cssVar(col))
            }
            return f
          }}
        />
      </div>
      <Legend items={[{ color: 'var(--def)', text: 'training' }, { color: 'var(--warn)', text: 'new data (validation)' }]} />
      <Readout>
        training error <b>{tr.toFixed(3)}</b> &nbsp;·&nbsp; new-data error <b>{va > 100 ? '> 100' : va.toFixed(3)}</b> &nbsp;·&nbsp; λ = <b>{lambda}</b>
      </Readout>
      <Say tone={va < low * 1.15 ? 'ok' : 'bad'}>
        {va < low * 1.15 ? 'พอดี: ผิดน้อยที่สุด (หรือเกือบ) บนข้อมูลใหม่' : tr > 0.15 ? 'Underfitting: เส้นแข็งเกินไป ผิดเยอะแม้แต่กับจุดที่ใช้ train' : 'Overfitting: วิ่งตามจุด train จนเก็บ noise มาด้วย ข้อมูลใหม่จึงผิดมากขึ้น'}
      </Say>
    </Widget>
  )
}

/* ---------------- c5: threshold ---------------- */

type Item = { score: number; y: number; jit: number }
function scores(pos: number, neg: number, seed: number): Item[] {
  const g = gaussian(seed)
  const r = mulberry32(seed + 1)
  return Array.from({ length: pos + neg }, (_, i) => ({ y: i < pos ? 1 : 0, score: sigmoid((i < pos ? 1.1 : -1.1) + 1.25 * g()), jit: r() }))
}
const SETS = { even: scores(30, 30, 5), rare: scores(5, 95, 9) }

export function ThresholdLab() {
  const [set, setSet] = useState<'even' | 'rare'>('even')
  const [t, setT] = useState(0.5)
  const items = SETS[set]
  const c = confusion(items, t)
  const m = metrics(c)
  const roc = useMemo(() => rocPoints(items), [items])
  const row = (name: string, v: number) => (
    <div className={s.bar} key={name}>
      <span>{name}</span>
      <span className={s.track}>
        <span className={s.fill} style={{ display: 'block', width: `${(v || 0) * 100}%` }} />
      </span>
      <b>{pc(v)}</b>
    </div>
  )
  return (
    <Widget title="Move the threshold" hint="Every dot is a patient. The model says “sick” to everyone right of the line. Drag the line, or tap.">
      <Chips
        label="Data"
        value={set}
        options={[
          { id: 'even', text: '30 sick, 30 healthy' },
          { id: 'rare', text: '5 sick, 95 healthy' },
        ]}
        onChange={(v) => setSet(v)}
      />
      <Stage
        label={`Threshold ${t.toFixed(2)}: ${c.tp} caught, ${c.fn} missed, ${c.fp} false alarms`}
        height={150}
        drag
        onPoint={(x) => setT(Math.max(0, Math.min(1.01, Math.round(x * 100) / 100)))}
        draw={(g, w, h) => {
          const f = axes(g, w, h, { xlo: 0, xhi: 1.02, ylo: 0, yhi: 1, bare: true })
          g.fillStyle = cssVar('--warn-soft')
          g.fillRect(f.X(t), f.top, Math.max(0, f.right - f.X(t)), f.bottom - f.top)
          for (const i of items) {
            const y = f.Y((i.y ? 0.56 : 0.08) + i.jit * 0.34)
            const good = i.score >= t === (i.y === 1)
            disc(g, f.X(i.score), y, 5, good ? classColor(i.y) : cssVar('--surface'), classColor(i.y))
          }
          g.strokeStyle = cssVar('--text')
          g.lineWidth = 2.5
          seg(g, f.X(t), f.top, f.X(t), f.bottom)
          return f
        }}
      />
      <Legend items={[{ color: 'var(--warn)', text: 'sick (top)' }, { color: 'var(--def)', text: 'healthy (bottom), hollow = wrong' }]} />
      <Controls>
        <Slider label="threshold" value={t} min={0} max={1.01} step={0.01} onChange={setT} />
      </Controls>
      <div className={s.split}>
        <div>
          <div className={s.confusion}>
            <span />
            <span className={s.dim}>says sick</span>
            <span className={s.dim}>says healthy</span>
            <span className={s.dim}>sick</span>
            <span className={`${s.big} ${s.right}`}>
              <b>{c.tp}</b>TP
            </span>
            <span className={`${s.big} ${s.wrong}`}>
              <b>{c.fn}</b>FN missed
            </span>
            <span className={s.dim}>healthy</span>
            <span className={`${s.big} ${s.wrong}`}>
              <b>{c.fp}</b>FP false alarm
            </span>
            <span className={`${s.big} ${s.right}`}>
              <b>{c.tn}</b>TN
            </span>
          </div>
          <div className={s.bars}>
            {row('precision', m.precision)}
            {row('recall', m.recall)}
            {row('F1', m.f1)}
            {row('accuracy', m.accuracy)}
          </div>
        </div>
        <Stage
          label={`ROC curve, area ${auc(roc).toFixed(2)}`}
          height={270}
          draw={(g, w, h) => {
            const f = axes(g, w, h, { xlo: 0, xhi: 1, ylo: 0, yhi: 1.02, xName: 'false alarms (FPR)', yName: `recall (TPR) · AUC = ${auc(roc).toFixed(2)}` })
            g.setLineDash([4, 4])
            g.strokeStyle = cssVar('--muted')
            seg(g, f.X(0), f.Y(0), f.X(1), f.Y(1))
            g.setLineDash([])
            g.strokeStyle = cssVar('--accent')
            g.lineWidth = 2.4
            g.beginPath()
            roc.forEach((p) => g.lineTo(f.X(p[0]), f.Y(p[1])))
            g.stroke()
            disc(g, f.X(c.fp / (c.fp + c.tn)), f.Y(c.tp / (c.tp + c.fn)), 7, cssVar('--warn'))
            return f
          }}
        />
      </div>
      <ButtonRow>
        <button onClick={() => setT(0.2)}>Miss nobody</button>
        <button onClick={() => setT(0.5)}>0.5</button>
        <button onClick={() => setT(0.85)}>Only when sure</button>
        <button onClick={() => setT(1.01)}>Always say healthy</button>
      </ButtonRow>
      {t > 1 && <Say tone="bad">{set === 'rare' ? 'Accuracy 95% ทั้งที่จับผู้ป่วยไม่ได้เลยสักคน นี่คือเหตุผลที่ดู accuracy อย่างเดียวไม่ได้' : 'ไม่ทายว่าป่วยเลย recall จึงเป็น 0 และ precision หาค่าไม่ได้ (0/0)'}</Say>}
    </Widget>
  )
}

/* ---------------- c6: k-NN ---------------- */

const MOONS: Labeled[] = (() => {
  const g = gaussian(12)
  return Array.from({ length: 60 }, (_, i) => {
    const c = i % 2
    const a = (Math.PI * (i >> 1)) / 29
    return c ? { x: 1 - Math.cos(a) + 0.2 * g() - 0.5, y: 0.45 - Math.sin(a) + 0.2 * g(), c } : { x: Math.cos(a) + 0.2 * g() - 0.5, y: Math.sin(a) - 0.05 + 0.2 * g(), c }
  })
})()
const MOON_BOX = { xlo: -2, xhi: 2, ylo: -1.2, yhi: 1.6, bare: true }
const soft = (c: number) => withAlpha(classColor(c), 0.17)

export function KnnLab() {
  const [k, setK] = useState(5)
  const [q, setQ] = useState<Pt>({ x: 0.1, y: 0.2 })
  const idx = nearest(MOONS, q, k)
  const c = vote(MOONS, idx)
  return (
    <Widget title="k-nearest neighbours" hint="Tap to place a new point (ring). Its k nearest neighbours vote. The background shows what any point would get.">
      <Controls>
        <Slider label="k" value={k} min={1} max={31} step={2} onChange={setK} />
      </Controls>
      <Stage
        label={`New point gets class ${c ? 'orange' : 'blue'} from ${k} neighbours`}
        height={300}
        onPoint={(x, y) => setQ({ x, y })}
        draw={(g, w, h) => {
          const f = axes(g, w, h, MOON_BOX)
          const cols = [soft(0), soft(1)]
          paint(g, f, (x, y) => cols[vote(MOONS, nearest(MOONS, { x, y }, k))], 8)
          g.strokeStyle = cssVar('--text')
          g.lineWidth = 1
          for (const i of idx) seg(g, f.X(q.x), f.Y(q.y), f.X(MOONS[i].x), f.Y(MOONS[i].y))
          for (const p of MOONS) disc(g, f.X(p.x), f.Y(p.y), 4.5, classColor(p.c))
          disc(g, f.X(q.x), f.Y(q.y), 8, classColor(c), cssVar('--text'))
          return f
        }}
      />
      <Readout>
        votes: blue <b>{idx.filter((i) => !MOONS[i].c).length}</b>, orange <b>{idx.filter((i) => MOONS[i].c).length}</b> → <b>{c ? 'orange' : 'blue'}</b>
      </Readout>
      <Say>{k === 1 ? 'k = 1: เส้นแบ่งขรุขระ มีเกาะเล็ก ๆ รอบจุดเดี่ยว (overfitting)' : k >= 23 ? 'k ใหญ่: เส้นแบ่งเรียบเกินไป รายละเอียดหาย (underfitting)' : 'k ปานกลาง: เส้นแบ่งเรียบพอดี'}</Say>
    </Widget>
  )
}

/* ---------------- c6: decision tree ---------------- */

function rules(t: TreeNode, pad = 0, out: { pad: number; text: string; c?: number }[] = []) {
  if (t.axis && t.yes && t.no) {
    out.push({ pad, text: `${t.axis} < ${fmt(t.at!)} ?` })
    rules(t.yes, pad + 1, out)
    rules(t.no, pad + 1, out)
  } else out.push({ pad, text: `${t.c ? 'orange' : 'blue'} (${t.n})`, c: t.c })
  return out
}

export function TreeLab() {
  const [depth, setDepth] = useState(2)
  const tree = useMemo(() => growTree(MOONS, depth), [depth])
  const right = MOONS.filter((p) => treePredict(tree, p) === p.c).length
  const list = rules(tree)
  return (
    <Widget title="A decision tree asks yes / no questions" hint="Every question cuts the plane with a straight line, across or down. Depth is how many questions in a row.">
      <Controls>
        <Slider label="depth" value={depth} min={0} max={7} step={1} onChange={setDepth} />
      </Controls>
      <Stage
        label={`Regions of a tree of depth ${depth}`}
        height={290}
        draw={(g, w, h) => {
          const f = axes(g, w, h, MOON_BOX)
          const cols = [soft(0), soft(1)]
          paint(g, f, (x, y) => cols[treePredict(tree, { x, y })], 5)
          for (const p of MOONS) disc(g, f.X(p.x), f.Y(p.y), 4.5, classColor(p.c))
          return f
        }}
      />
      <Readout>
        training points right: <b>{right} / 60</b> &nbsp;·&nbsp; leaves: <b>{list.filter((r) => r.c !== undefined).length}</b>
      </Readout>
      {depth <= 3 ? (
        <div className={s.code} aria-label="The questions">
          {list.map((r, i) => (
            <div key={i} style={{ paddingLeft: 12 + r.pad * 22, color: r.c === undefined ? undefined : `var(${r.c ? '--warn' : '--def'})` }}>
              {i && list[i - 1].pad < r.pad ? 'yes → ' : i ? 'no → ' : ''}
              {r.text}
            </div>
          ))}
        </div>
      ) : (
        <Say tone={depth > 5 ? 'bad' : undefined}>ลึกมากจนมีกล่องเล็ก ๆ เพื่อเก็บจุดเดียว: ต้นไม้เริ่มจำข้อมูล (overfitting)</Say>
      )}
    </Widget>
  )
}

/* ---------------- c6: SVM margin ---------------- */

const TWO: Labeled[] = [
  [-2.4, -0.6], [-1.9, 0.7], [-1.5, -1.3], [-2.7, 1.4], [-1.1, -0.2], [-0.9, -1.7], [-1.8, -0.4], [-2.9, 0.2],
  [1.6, 0.4], [1.0, 1.7], [2.3, 1.1], [1.9, -0.6], [2.8, 0.3], [0.9, 0.6], [2.2, 1.9], [1.5, 1.2],
].map(([x, y], i) => ({ x, y, c: i < 8 ? 0 : 1 }))
const WIDEST = (() => {
  let best = { a: 0, d: 0, m: -9 }
  for (let a = -90; a <= 90; a += 1)
    for (let d = -2; d <= 2; d += 0.02) {
      const m = margin(TWO, (a * Math.PI) / 180, d)
      if (m > best.m) best = { a, d, m }
    }
  return best
})()

export function MarginLab() {
  const [deg, setDeg] = useState(-25)
  const [d, setD] = useState(0.2)
  const a = (deg * Math.PI) / 180
  const m = margin(TWO, a, d)
  return (
    <Widget title="SVM: the widest street" hint="Many lines separate the two groups. Turn and slide the line to make the empty street as wide as possible.">
      <Controls>
        <Slider label="turn (degrees)" value={deg} min={-90} max={90} step={1} onChange={setDeg} />
        <Slider label="slide" value={d} min={-2} max={2} step={0.02} onChange={setD} />
      </Controls>
      <Stage
        label={`Street half-width ${fmt(Math.max(0, m))}`}
        height={290}
        draw={(g, w, h) => {
          const f = axes(g, w, h, { xlo: -3.2, xhi: 3.2, ylo: -2.2, yhi: 2.4, equal: true, bare: true })
          const [cx, cy] = [Math.cos(a), Math.sin(a)]
          g.save()
          g.beginPath()
          g.rect(f.left, f.top, f.right - f.left, f.bottom - f.top)
          g.clip()
          const line = (off: number, dash: number[], width: number) => {
            g.setLineDash(dash)
            g.lineWidth = width
            const [x0, y0] = [cx * (d + off), cy * (d + off)]
            seg(g, f.X(x0 - cy * 9), f.Y(y0 + cx * 9), f.X(x0 + cy * 9), f.Y(y0 - cx * 9))
          }
          if (m > 0) {
            g.strokeStyle = withAlpha(cssVar('--accent'), 0.18)
            line(0, [], 2 * m * (f.X(1) - f.X(0)))
            g.strokeStyle = cssVar('--accent')
            line(m, [5, 4], 1.3)
            line(-m, [5, 4], 1.3)
          }
          g.strokeStyle = cssVar(m > 0 ? '--accent' : '--bad')
          line(0, [], 2.6)
          g.restore()
          g.setLineDash([])
          for (const p of TWO) {
            const t = (cx * p.x + cy * p.y - d) * (p.c ? 1 : -1)
            disc(g, f.X(p.x), f.Y(p.y), 5.5, classColor(p.c), m > 0 && t < m + 0.03 ? cssVar('--text') : undefined)
          }
          return f
        }}
      />
      <ButtonRow>
        <button onClick={() => (setDeg(WIDEST.a), setD(+WIDEST.d.toFixed(2)))}>Widest street</button>
        <button onClick={() => (setDeg(-25), setD(0.2))}>Reset</button>
      </ButtonRow>
      <Readout>
        margin = <b>{m > 0 ? m.toFixed(2) : 'none'}</b> &nbsp;·&nbsp; widest possible ≈ <b>{WIDEST.m.toFixed(2)}</b>
      </Readout>
      <Say tone={m <= 0 ? 'bad' : m > WIDEST.m * 0.97 ? 'ok' : undefined}>{m <= 0 ? 'เส้นนี้แบ่งผิดบางจุด' : m > WIDEST.m * 0.97 ? 'กว้างที่สุดแล้ว จุดที่มีวงแหวนคือ support vectors: มีแค่จุดพวกนี้ที่กำหนดเส้น' : 'แบ่งถูกหมด แต่ถนนยังกว้างได้อีก'}</Say>
    </Widget>
  )
}

/* ---------------- c6: k-means ---------------- */

const BLOBS: Pt[] = (() => {
  const g = gaussian(31)
  return [
    [-1.6, 0.9],
    [1.5, 1.1],
    [0.2, -1.1],
  ].flatMap(([x, y]) => Array.from({ length: 22 }, () => ({ x: x + 0.48 * g(), y: y + 0.42 * g() })))
})()
const STARTS: Record<string, Pt[]> = {
  ok: [{ x: -0.6, y: 1.6 }, { x: 0.4, y: 0.4 }, { x: 1.8, y: -1.6 }],
  bad: [{ x: -0.1, y: -1.6 }, { x: -0.4, y: 1.5 }, { x: 0.1, y: -1.3 }],
}

export function KMeansLab() {
  const [start, setStart] = useState('ok')
  const [centers, setCenters] = useState(STARTS.ok)
  const [moved, setMoved] = useState(0)
  const [run, setRun] = useState(false)
  // even = nobody has chosen yet or centres just moved; odd = points have chosen
  const who = useMemo(() => assign(BLOBS, centers), [centers])
  const shown = moved % 2 === 1
  const next = moveCenters(BLOBS, centers, who)
  const still = moved > 0 && next.every((c, i) => Math.hypot(c.x - centers[i].x, c.y - centers[i].y) < 1e-6)
  const step = () => {
    if (shown) setCenters(next)
    setMoved(moved + 1)
  }
  const going = run && !(still && shown)
  useEffect(() => {
    if (!going) return
    const t = setTimeout(step, 550)
    return () => clearTimeout(t)
  })
  const reset = (id = start) => (setStart(id), setCenters(STARTS[id]), setMoved(0), setRun(false))
  return (
    <Widget title="k-means, step by step" hint="No labels here. Two moves repeat: every point picks its nearest centre (✕), then every centre moves to the middle of its points.">
      <Chips
        label="Starting centres"
        value={start}
        options={[
          { id: 'ok', text: 'Start A' },
          { id: 'bad', text: 'Start B (unlucky)' },
        ]}
        onChange={reset}
      />
      <Stage
        label={`Three centres after ${moved} moves`}
        height={280}
        draw={(g, w, h) => {
          const f = axes(g, w, h, { xlo: -3, xhi: 3, ylo: -2.3, yhi: 2.3, bare: true })
          BLOBS.forEach((p, i) => disc(g, f.X(p.x), f.Y(p.y), 4.5, moved ? withAlpha(classColor(who[i]), 0.75) : withAlpha(cssVar('--muted'), 0.6)))
          centers.forEach((c, k) => {
            if (shown) arrow(g, f.X(c.x), f.Y(c.y), f.X(next[k].x), f.Y(next[k].y), cssVar('--text'), 1.6)
            disc(g, f.X(c.x), f.Y(c.y), 11, classColor(k), cssVar('--surface'))
            g.strokeStyle = cssVar('--surface')
            g.lineWidth = 2.4
            seg(g, f.X(c.x) - 4, f.Y(c.y) - 4, f.X(c.x) + 4, f.Y(c.y) + 4)
            seg(g, f.X(c.x) - 4, f.Y(c.y) + 4, f.X(c.x) + 4, f.Y(c.y) - 4)
          })
          return f
        }}
      />
      <ButtonRow>
        <button onClick={step} disabled={still && shown}>
          {shown ? 'Move the centres' : 'Points choose'}
        </button>
        <button onClick={() => setRun(!going)} disabled={still && shown}>
          {going ? 'Pause' : 'Run'}
        </button>
        <button onClick={() => reset()}>Reset</button>
      </ButtonRow>
      <Readout>
        total squared distance to own centre = <b>{moved ? inertia(BLOBS, centers, who).toFixed(1) : '–'}</b>
      </Readout>
      {still && shown && <Say tone={start === 'ok' ? 'ok' : 'bad'}>{start === 'ok' ? 'นิ่งแล้ว: ไม่มีจุดไหนเปลี่ยนกลุ่ม' : 'นิ่งแล้วแต่ไม่ใช่คำตอบที่ดี: เริ่มไม่ดีก็ติดอยู่ตรงนี้ จึงควรลองหลายจุดเริ่มต้นแล้วเลือกครั้งที่ค่าด้านบนน้อยที่สุด'}</Say>}
    </Widget>
  )
}

/* ---------------- c6: PCA ---------------- */

const OVAL: Pt[] = (() => {
  const g = gaussian(44)
  return Array.from({ length: 70 }, () => {
    const [u, v] = [1.25 * g(), 0.35 * g()]
    const a = 0.6
    return { x: u * Math.cos(a) - v * Math.sin(a), y: u * Math.sin(a) + v * Math.cos(a) }
  })
})()
const BEST_DIR = Array.from({ length: 180 }, (_, d) => d - 90).reduce((b, d) => (spread(OVAL, (d * Math.PI) / 180) > spread(OVAL, (b * Math.PI) / 180) ? d : b), 0)

export function PcaLab() {
  const [deg, setDeg] = useState(-40)
  const a = (deg * Math.PI) / 180
  const share = spread(OVAL, a) / (spread(OVAL, a) + spread(OVAL, a + Math.PI / 2))
  return (
    <Widget title="PCA: squash two numbers into one" hint="Every point drops onto the line. Turn the line so the shadows stay as spread out as possible: that keeps the most information.">
      <Controls>
        <Slider label="turn (degrees)" value={deg} min={-90} max={89} step={1} onChange={setDeg} />
      </Controls>
      <Stage
        label={`Direction at ${deg} degrees keeps ${pc(share)} of the variance`}
        height={290}
        draw={(g, w, h) => {
          const f = axes(g, w, h, { xlo: -3.2, xhi: 3.2, ylo: -2.4, yhi: 2.4, equal: true, bare: true })
          const [cx, cy] = [Math.cos(a), Math.sin(a)]
          g.strokeStyle = cssVar('--accent')
          g.lineWidth = 2
          seg(g, f.X(-3 * cx), f.Y(-3 * cy), f.X(3 * cx), f.Y(3 * cy))
          g.lineWidth = 1
          for (const p of OVAL) {
            const t = cx * p.x + cy * p.y
            g.strokeStyle = withAlpha(cssVar('--muted'), 0.4)
            seg(g, f.X(p.x), f.Y(p.y), f.X(t * cx), f.Y(t * cy))
            disc(g, f.X(p.x), f.Y(p.y), 3.4, withAlpha(cssVar('--def'), 0.7))
            disc(g, f.X(t * cx), f.Y(t * cy), 3, cssVar('--warn'))
          }
          return f
        }}
      />
      <ButtonRow>
        <button onClick={() => setDeg(BEST_DIR)}>First principal component</button>
      </ButtonRow>
      <Readout>
        spread kept = <b>{pc(share)}</b>
      </Readout>
    </Widget>
  )
}
