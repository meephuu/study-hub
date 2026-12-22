/**
 * A small digit network (64 → 32 → 10), trained offline and shipped as rounded weights.
 * Data: "Optical Recognition of Handwritten Digits" (Alpaydin & Kaynak, UCI), as bundled with scikit-learn.
 * Each picture is 32 × 32 ink pixels counted in 4 × 4 blocks → 8 × 8 numbers from 0 to 16.
 */
import net from './digits-net.json'
import { softmax, type Pt } from './calc'

export const SAMPLES: number[][] = net.samples

export function readDigit(cells: number[]): number[] {
  const x = cells.map((v) => v / 16)
  const h = net.w1.map((w, i) => Math.max(0, w.reduce((s, v, k) => s + v * x[k], net.b1[i])))
  return softmax(net.w2.map((w, i) => w.reduce((s, v, k) => s + v * h[k], net.b2[i])))
}

/** strokes in any units → the 8 × 8 counts the network expects: scaled to full height, centred, drawn with a thick pen */
export function toCells(strokes: Pt[][], pen = 2.2): number[] {
  const all = strokes.flat()
  if (!all.length) return Array(64).fill(0)
  const [x0, x1] = [Math.min(...all.map((p) => p.x)), Math.max(...all.map((p) => p.x))]
  const [y0, y1] = [Math.min(...all.map((p) => p.y)), Math.max(...all.map((p) => p.y))]
  const room = 32 - 2 * pen
  const k = room / Math.max(y1 - y0, (x1 - x0) * 1.15, 1e-6)
  const at = (p: Pt) => ({ x: 16 + (p.x - (x0 + x1) / 2) * k, y: 16 + (p.y - (y0 + y1) / 2) * k })
  const lines = strokes.map((s) => s.map(at))
  const cells = Array(64).fill(0)
  for (let r = 0; r < 32; r++)
    for (let c = 0; c < 32; c++) {
      const [px, py] = [c + 0.5, r + 0.5]
      const ink = lines.some((s) =>
        s.some((a, i) => {
          const b = s[i + 1] ?? a
          const [dx, dy] = [b.x - a.x, b.y - a.y]
          const t = Math.max(0, Math.min(1, ((px - a.x) * dx + (py - a.y) * dy) / (dx * dx + dy * dy || 1)))
          return (px - a.x - t * dx) ** 2 + (py - a.y - t * dy) ** 2 <= pen * pen
        }),
      )
      if (ink) cells[(r >> 2) * 8 + (c >> 2)]++
    }
  return cells
}
