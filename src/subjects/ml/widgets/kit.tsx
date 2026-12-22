/** Drawing kit for the ML widgets: a plot frame with any y range, a canvas you can click or drag on, chips and small marks. */
import { useRef, type PointerEvent, type ReactNode } from 'react'
import { useCanvas } from '@/lib/hooks'
import { fmt } from '@/lib/math'
import { cssVar, niceTicks, withAlpha } from '@/lib/plot'
import s from './ml.module.css'

/** the two class colours (blue / orange) and a third, readable in both themes */
export const classColor = (c: number) => cssVar(['--def', '--warn', '--ex'][c % 3])

export interface Axes {
  X: (x: number) => number
  Y: (y: number) => number
  invX: (px: number) => number
  invY: (py: number) => number
  left: number
  right: number
  top: number
  bottom: number
}
export interface AxesOptions {
  xlo: number
  xhi: number
  ylo: number
  yhi: number
  xName?: string
  yName?: string
  /** one unit is as long on x as on y (vectors, distances) */
  equal?: boolean
  /** hide grid and numbers */
  bare?: boolean
}

export function axes(g: CanvasRenderingContext2D, w: number, h: number, o: AxesOptions): Axes {
  const L = o.bare ? 8 : 42
  const R = 12
  const T = o.yName && !o.bare ? 26 : 12
  const B = o.bare ? 8 : o.xName ? 40 : 26
  let { xlo, xhi, ylo, yhi } = o
  if (o.equal) {
    const ux = (w - L - R) / (xhi - xlo)
    const uy = (h - T - B) / (yhi - ylo)
    if (ux > uy) {
      const add = ((w - L - R) / uy - (xhi - xlo)) / 2
      xlo -= add
      xhi += add
    } else {
      const add = ((h - T - B) / ux - (yhi - ylo)) / 2
      ylo -= add
      yhi += add
    }
  }
  const kx = (w - L - R) / (xhi - xlo)
  const ky = (h - T - B) / (yhi - ylo)
  const a: Axes = {
    X: (x) => L + (x - xlo) * kx,
    Y: (y) => h - B - (y - ylo) * ky,
    invX: (px) => xlo + (px - L) / kx,
    invY: (py) => ylo + (h - B - py) / ky,
    left: L,
    right: w - R,
    top: T,
    bottom: h - B,
  }
  g.clearRect(0, 0, w, h)
  g.font = '11px system-ui, sans-serif'
  g.lineWidth = 1
  if (!o.bare) {
    g.textBaseline = 'middle'
    g.textAlign = 'right'
    for (const v of niceTicks(ylo, yhi, 5)) {
      g.strokeStyle = cssVar(v === 0 ? '--muted' : '--border')
      seg(g, a.left, a.Y(v), a.right, a.Y(v))
      g.fillStyle = cssVar('--muted')
      g.fillText(fmt(v), L - 6, a.Y(v))
    }
    g.textBaseline = 'top'
    g.textAlign = 'center'
    for (const v of niceTicks(xlo, xhi, w < 420 ? 5 : 8)) {
      g.strokeStyle = cssVar(v === 0 ? '--muted' : '--border')
      seg(g, a.X(v), a.top, a.X(v), a.bottom)
      g.fillStyle = cssVar('--muted')
      g.fillText(fmt(v), a.X(v), a.bottom + 6)
    }
    if (o.xName) g.fillText(o.xName, (a.left + a.right) / 2, a.bottom + 22)
    if (o.yName) {
      g.textAlign = 'left'
      g.textBaseline = 'middle'
      g.fillText(o.yName, a.left - 4, 12)
    }
  }
  return a
}

export function seg(g: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number) {
  g.beginPath()
  g.moveTo(x1, y1)
  g.lineTo(x2, y2)
  g.stroke()
}
export function disc(g: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string, ring?: string) {
  g.beginPath()
  g.arc(x, y, r, 0, 2 * Math.PI)
  g.fillStyle = fill
  g.fill()
  if (ring) {
    g.strokeStyle = ring
    g.lineWidth = 2
    g.stroke()
  }
}
export function arrow(g: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, color: string, width = 2.6) {
  const len = Math.hypot(x2 - x1, y2 - y1)
  if (len < 2) return
  const [ux, uy] = [(x2 - x1) / len, (y2 - y1) / len]
  const head = Math.min(11, len * 0.6)
  g.strokeStyle = g.fillStyle = color
  g.lineWidth = width
  seg(g, x1, y1, x2 - ux * head * 0.8, y2 - uy * head * 0.8)
  g.beginPath()
  g.moveTo(x2, y2)
  g.lineTo(x2 - ux * head - uy * head * 0.5, y2 - uy * head + ux * head * 0.5)
  g.lineTo(x2 - ux * head + uy * head * 0.5, y2 - uy * head - ux * head * 0.5)
  g.fill()
}
/** text on a small background patch, so it stays readable over lines */
export function label(g: CanvasRenderingContext2D, text: string, x: number, y: number, color = cssVar('--text'), bold = false) {
  g.font = `${bold ? '600 ' : ''}12px system-ui, sans-serif`
  const m = g.measureText(text).width
  const x0 = g.textAlign === 'center' ? x - m / 2 : g.textAlign === 'right' ? x - m : x
  g.fillStyle = withAlpha(cssVar('--surface'), 0.82)
  g.fillRect(x0 - 2, y - 8, m + 4, 16)
  g.fillStyle = color
  g.textBaseline = 'middle'
  g.fillText(text, x, y)
}
/** a curve clipped to the plot area */
export function curve(g: CanvasRenderingContext2D, a: Axes, f: (x: number) => number, color: string, width = 2.4, dash: number[] = []) {
  g.save()
  g.beginPath()
  g.rect(a.left, a.top, a.right - a.left, a.bottom - a.top)
  g.clip()
  g.beginPath()
  const n = 240
  for (let i = 0; i <= n; i++) {
    const px = a.left + ((a.right - a.left) * i) / n
    const py = Math.max(-1e4, Math.min(1e4, a.Y(f(a.invX(px)))))
    if (i) g.lineTo(px, py)
    else g.moveTo(px, py)
  }
  g.strokeStyle = color
  g.lineWidth = width
  g.setLineDash(dash)
  g.stroke()
  g.restore()
}
/** colour the plot area by f(x, y) → css colour, in blocks of `size` px */
export function paint(g: CanvasRenderingContext2D, a: Axes, f: (x: number, y: number) => string, size = 6) {
  for (let px = a.left; px < a.right; px += size)
    for (let py = a.top; py < a.bottom; py += size) {
      g.fillStyle = f(a.invX(px + size / 2), a.invY(py + size / 2))
      g.fillRect(px, py, Math.min(size, a.right - px), Math.min(size, a.bottom - py))
    }
}

type Phase = 'down' | 'move'

/**
 * Canvas for one plot. `draw` returns the axes it used, so pointer events arrive in data coordinates.
 * `drag` also reports moves while pressed (and stops the page scrolling under the finger).
 */
export function Stage({
  draw,
  label: aria,
  height = 280,
  onPoint,
  drag,
}: {
  draw: (g: CanvasRenderingContext2D, w: number, h: number) => Axes | void
  label: string
  height?: number
  onPoint?: (x: number, y: number, phase: Phase) => void
  drag?: boolean
}) {
  const last = useRef<Axes | null>(null)
  const ref = useCanvas((g, w, h) => {
    last.current = draw(g, w, h) ?? null
  })
  const send = (e: PointerEvent<HTMLCanvasElement>, phase: Phase) => {
    const a = last.current
    if (!a || !onPoint) return
    const r = e.currentTarget.getBoundingClientRect()
    onPoint(a.invX(e.clientX - r.left), a.invY(e.clientY - r.top), phase)
  }
  return (
    <canvas
      ref={ref}
      className={s.stage}
      style={{ height, touchAction: drag ? 'none' : undefined, cursor: onPoint ? (drag ? 'grab' : 'crosshair') : undefined }}
      role="img"
      aria-label={aria}
      onPointerDown={(e) => {
        if (drag) e.currentTarget.setPointerCapture(e.pointerId)
        send(e, 'down')
      }}
      onPointerMove={(e) => {
        if (drag && e.buttons) send(e, 'move')
      }}
    />
  )
}

/** one-of-many choice */
export function Chips<T extends string | number>({ label: aria, value, options, onChange }: { label: string; value: T; options: { id: T; text: string }[]; onChange: (v: T) => void }) {
  return (
    <div className={s.chips} role="group" aria-label={aria}>
      {options.map((o) => (
        <button key={o.id} type="button" aria-pressed={o.id === value} className={`${s.chip} ${o.id === value ? s.chipOn : ''}`} onClick={() => onChange(o.id)}>
          {o.text}
        </button>
      ))}
    </div>
  )
}

/** feedback line: neutral, good or bad */
export function Say({ tone, children }: { tone?: 'ok' | 'bad'; children: ReactNode }) {
  return (
    <p className={`${s.say} ${tone ? s[tone] : ''}`} aria-live="polite">
      {children}
    </p>
  )
}

export function Legend({ items }: { items: { color: string; text: string; line?: boolean }[] }) {
  return (
    <div className={s.legend}>
      {items.map((i) => (
        <span key={i.text}>
          <i className={i.line ? s.keyLine : s.keyDot} style={{ background: i.color }} />
          {i.text}
        </span>
      ))}
    </div>
  )
}
