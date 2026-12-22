/** Pure logic behind the ML widgets (no React, no canvas), unit tested in calc.test.ts. */
import { mulberry32 } from '@/lib/random'

export type Matrix = number[][]
export interface Pt {
  x: number
  y: number
}

/* ---------------- vectors and matrices ---------------- */

export const dot = (a: number[], b: number[]) => a.reduce((s, v, i) => s + v * b[i], 0)
export const norm = (a: number[]) => Math.sqrt(dot(a, a))

/** null when the inner sizes don't match */
export function matMul(A: Matrix, B: Matrix): Matrix | null {
  if (A[0].length !== B.length) return null
  return A.map((row) => B[0].map((_, j) => row.reduce((s, v, k) => s + v * B[k][j], 0)))
}

/** NumPy's broadcasting rule: compare from the right; sizes must be equal, or one of them 1. */
export function broadcast(a: number[], b: number[]): number[] | null {
  const n = Math.max(a.length, b.length)
  const out: number[] = []
  for (let i = 1; i <= n; i++) {
    const x = a[a.length - i] ?? 1
    const y = b[b.length - i] ?? 1
    if (x !== y && x !== 1 && y !== 1) return null
    out.unshift(x === 1 ? y : x)
  }
  return out
}

/** Gaussian elimination with partial pivoting. */
export function solve(A: Matrix, b: number[]): number[] {
  const n = b.length
  const M = A.map((r, i) => [...r, b[i]])
  for (let c = 0; c < n; c++) {
    let p = c
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r
    ;[M[c], M[p]] = [M[p], M[c]]
    for (let r = c + 1; r < n; r++) {
      const f = M[r][c] / M[c][c]
      for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]
    }
  }
  const x = new Array<number>(n).fill(0)
  for (let r = n - 1; r >= 0; r--) {
    let s = M[r][n]
    for (let k = r + 1; k < n; k++) s -= M[r][k] * x[k]
    x[r] = s / M[r][r]
  }
  return x
}

/* ---------------- lines and curves ---------------- */

export const mseLine = (pts: Pt[], w: number, b: number) => pts.reduce((s, p) => s + (p.y - (w * p.x + b)) ** 2, 0) / pts.length

/** gradient of the MSE of ŷ = wx + b */
export function gradLine(pts: Pt[], w: number, b: number): [number, number] {
  let gw = 0
  let gb = 0
  for (const p of pts) {
    const e = w * p.x + b - p.y
    gw += 2 * e * p.x
    gb += 2 * e
  }
  return [gw / pts.length, gb / pts.length]
}

/** least-squares line */
export function fitLine(pts: Pt[]): [number, number] {
  const mx = pts.reduce((s, p) => s + p.x, 0) / pts.length
  const my = pts.reduce((s, p) => s + p.y, 0) / pts.length
  const w = pts.reduce((s, p) => s + (p.x - mx) * (p.y - my), 0) / pts.reduce((s, p) => s + (p.x - mx) ** 2, 0)
  return [w, my - w * mx]
}

/** Ridge polynomial fit; x should be about −1…1. The constant term is not penalised. */
export function polyFit(pts: Pt[], degree: number, lambda = 0): number[] {
  const n = degree + 1
  const A: Matrix = Array.from({ length: n }, () => new Array<number>(n).fill(0))
  const b = new Array<number>(n).fill(0)
  for (const p of pts) {
    const pow = Array.from({ length: n }, (_, k) => p.x ** k)
    for (let i = 0; i < n; i++) {
      b[i] += pow[i] * p.y
      for (let j = 0; j < n; j++) A[i][j] += pow[i] * pow[j]
    }
  }
  for (let i = 0; i < n; i++) A[i][i] += (i ? lambda : 0) + 1e-9
  return solve(A, b)
}
export const polyAt = (c: number[], x: number) => c.reduceRight((s, v) => s * x + v, 0)
export const polyMse = (c: number[], pts: Pt[]) => pts.reduce((s, p) => s + (p.y - polyAt(c, p.x)) ** 2, 0) / pts.length

/* ---------------- classification ---------------- */

export const sigmoid = (z: number) => 1 / (1 + Math.exp(-z))
/** loss of one example with label y and predicted probability p */
export const bce = (y: number, p: number) => -(y * Math.log(Math.max(p, 1e-12)) + (1 - y) * Math.log(Math.max(1 - p, 1e-12)))
export function softmax(z: number[]): number[] {
  const m = Math.max(...z)
  const e = z.map((v) => Math.exp(v - m))
  const s = e.reduce((a, b) => a + b, 0)
  return e.map((v) => v / s)
}

export interface Confusion {
  tp: number
  fp: number
  fn: number
  tn: number
}
export function confusion(items: { score: number; y: number }[], threshold: number): Confusion {
  const c = { tp: 0, fp: 0, fn: 0, tn: 0 }
  for (const { score, y } of items) {
    if (score >= threshold) c[y ? 'tp' : 'fp']++
    else c[y ? 'fn' : 'tn']++
  }
  return c
}
/** NaN when the ratio has no meaning (0 / 0) */
export function metrics({ tp, fp, fn, tn }: Confusion) {
  const precision = tp / (tp + fp)
  const recall = tp / (tp + fn)
  return { accuracy: (tp + tn) / (tp + fp + fn + tn), precision, recall, f1: (2 * tp) / (2 * tp + fp + fn) }
}

/* ---------------- k-NN and k-means ---------------- */

export interface Labeled extends Pt {
  c: number
}
/** indexes of the k nearest points; sx, sy stretch the axes (feature scaling) */
export function nearest(pts: Pt[], q: Pt, k: number, sx = 1, sy = 1): number[] {
  return pts
    .map((p, i) => ({ i, d: ((p.x - q.x) * sx) ** 2 + ((p.y - q.y) * sy) ** 2 }))
    .sort((a, b) => a.d - b.d || a.i - b.i)
    .slice(0, k)
    .map((o) => o.i)
}
export function vote(pts: Labeled[], idx: number[]): number {
  const n = new Map<number, number>()
  for (const i of idx) n.set(pts[i].c, (n.get(pts[i].c) ?? 0) + 1)
  // ties go to the class of the nearest point (Map keeps insertion order)
  return [...n].reduce((a, b) => (b[1] > a[1] ? b : a))[0]
}

export const assign = (pts: Pt[], centers: Pt[]) => pts.map((p) => nearest(centers, p, 1)[0])
export const moveCenters = (pts: Pt[], centers: Pt[], who: number[]): Pt[] =>
  centers.map((c, k) => {
    const own = pts.filter((_, i) => who[i] === k)
    return own.length ? { x: own.reduce((s, p) => s + p.x, 0) / own.length, y: own.reduce((s, p) => s + p.y, 0) / own.length } : c
  })
export const inertia = (pts: Pt[], centers: Pt[], who: number[]) => pts.reduce((s, p, i) => s + (p.x - centers[who[i]].x) ** 2 + (p.y - centers[who[i]].y) ** 2, 0)

/* ---------------- perceptron ---------------- */

export interface Neuron {
  w1: number
  w2: number
  b: number
}
export const fires = (n: Neuron, p: Pt) => (n.w1 * p.x + n.w2 * p.y + n.b >= 0 ? 1 : 0)
/** perceptron rule for one example: w ← w + η (y − ŷ) x */
export function perceptronStep(n: Neuron, p: Labeled, eta: number): Neuron {
  const e = p.c - fires(n, p)
  return { w1: n.w1 + eta * e * p.x, w2: n.w2 + eta * e * p.y, b: n.b + eta * e }
}

/* ---------------- the two-weight network used to teach backpropagation ---------------- */

export interface TinyNet {
  w1: number
  b1: number
  w2: number
  b2: number
}
/** z = w1·x + b1, h = ReLU(z), ŷ = w2·h + b2, L = (ŷ − y)² */
export function tinyPass(n: TinyNet, x: number, y: number) {
  const z = n.w1 * x + n.b1
  const h = Math.max(0, z)
  const yhat = n.w2 * h + n.b2
  const loss = (yhat - y) ** 2
  const dY = 2 * (yhat - y)
  const dH = dY * n.w2
  const dZ = dH * (z > 0 ? 1 : 0)
  return { z, h, yhat, loss, dY, dH, dZ, dW2: dY * h, dB2: dY, dW1: dZ * x, dB1: dZ }
}
export function tinyUpdate(n: TinyNet, x: number, y: number, eta: number): TinyNet {
  const g = tinyPass(n, x, y)
  return { w1: n.w1 - eta * g.dW1, b1: n.b1 - eta * g.dB1, w2: n.w2 - eta * g.dW2, b2: n.b2 - eta * g.dB2 }
}

/* ---------------- a small multi-layer network, trained in the browser ---------------- */

/** 2 inputs → `hidden` tanh units → 1 sigmoid output, full-batch Adam on binary cross-entropy. */
export class SmallNet {
  /** per hidden unit: w1, w2, b, then its output weight; the last entry is the output bias */
  p: number[]
  private m: number[]
  private v: number[]
  private t = 0
  constructor(
    public hidden: number,
    seed = 1,
  ) {
    const r = mulberry32(seed)
    this.p = Array.from({ length: hidden * 4 + 1 }, (_, i) => (i === hidden * 4 ? 0 : (r() * 2 - 1) * 1.2))
    this.m = this.p.map(() => 0)
    this.v = this.p.map(() => 0)
  }
  copy(): SmallNet {
    const n = new SmallNet(this.hidden)
    n.p = [...this.p]
    n.m = [...this.m]
    n.v = [...this.v]
    n.t = this.t
    return n
  }
  unit(k: number, x: number, y: number): number {
    const i = k * 4
    return Math.tanh(this.p[i] * x + this.p[i + 1] * y + this.p[i + 2])
  }
  predict(x: number, y: number): number {
    let z = this.p[this.hidden * 4]
    for (let k = 0; k < this.hidden; k++) z += this.p[k * 4 + 3] * this.unit(k, x, y)
    return sigmoid(z)
  }
  loss(pts: Labeled[]): number {
    return pts.reduce((s, p) => s + bce(p.c, this.predict(p.x, p.y)), 0) / pts.length
  }
  accuracy(pts: Labeled[]): number {
    return pts.filter((p) => (this.predict(p.x, p.y) >= 0.5 ? 1 : 0) === p.c).length / pts.length
  }
  gradient(pts: Labeled[]): number[] {
    const g = this.p.map(() => 0)
    for (const p of pts) {
      const h = Array.from({ length: this.hidden }, (_, k) => this.unit(k, p.x, p.y))
      const e = (this.predict(p.x, p.y) - p.c) / pts.length
      for (let k = 0; k < this.hidden; k++) {
        const i = k * 4
        const back = e * this.p[i + 3] * (1 - h[k] ** 2)
        g[i] += back * p.x
        g[i + 1] += back * p.y
        g[i + 2] += back
        g[i + 3] += e * h[k]
      }
      g[this.hidden * 4] += e
    }
    return g
  }
  step(pts: Labeled[], eta = 0.05) {
    const g = this.gradient(pts)
    this.t++
    for (let i = 0; i < g.length; i++) {
      this.m[i] = 0.9 * this.m[i] + 0.1 * g[i]
      this.v[i] = 0.999 * this.v[i] + 0.001 * g[i] ** 2
      this.p[i] -= (eta * (this.m[i] / (1 - 0.9 ** this.t))) / (Math.sqrt(this.v[i] / (1 - 0.999 ** this.t)) + 1e-8)
    }
  }
}

/* ---------------- text ---------------- */

export const words = (text: string) => text.toLowerCase().match(/[\p{L}\p{M}\p{N}']+/gu) ?? []

export interface TfIdf {
  vocab: string[]
  counts: Matrix
  idf: number[]
  tfidf: Matrix
}
/** tf = count in the document, idf = ln(N / df): the plain textbook form (scikit-learn smooths and normalises). */
export function tfIdf(docs: string[]): TfIdf {
  const toks = docs.map(words)
  const vocab = [...new Set(toks.flat())].sort()
  const counts = toks.map((t) => vocab.map((w) => t.filter((x) => x === w).length))
  const idf = vocab.map((_, j) => Math.log(docs.length / counts.filter((r) => r[j] > 0).length))
  return { vocab, counts, idf, tfidf: counts.map((r) => r.map((c, j) => c * idf[j])) }
}
export const cosine = (a: number[], b: number[]) => dot(a, b) / (norm(a) * norm(b) || 1)

/* ---------------- sample data ---------------- */

/** standard normal numbers from a seeded generator */
export function gaussian(seed: number): () => number {
  const r = mulberry32(seed)
  return () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r())
}

/* ---------------- decision tree ---------------- */

export interface TreeNode {
  /** majority class of the points here */
  c: number
  n: number
  gini: number
  /** the question, when this node splits: is `axis` < `at`? */
  axis?: 'x' | 'y'
  at?: number
  yes?: TreeNode
  no?: TreeNode
}
export function gini(pts: Labeled[]): number {
  if (!pts.length) return 0
  const n = new Map<number, number>()
  for (const p of pts) n.set(p.c, (n.get(p.c) ?? 0) + 1)
  return 1 - [...n.values()].reduce((s, v) => s + (v / pts.length) ** 2, 0)
}
/** greedy two-way splits that lower the weighted Gini impurity the most */
export function growTree(pts: Labeled[], depth: number): TreeNode {
  const node: TreeNode = { c: vote(pts, pts.map((_, i) => i)), n: pts.length, gini: gini(pts) }
  if (depth === 0 || node.gini === 0) return node
  let best = node.gini - 1e-9
  for (const axis of ['x', 'y'] as const) {
    const v = [...new Set(pts.map((p) => p[axis]))].sort((a, b) => a - b)
    for (let i = 1; i < v.length; i++) {
      const at = (v[i - 1] + v[i]) / 2
      const l = pts.filter((p) => p[axis] < at)
      const r = pts.filter((p) => p[axis] >= at)
      const g = (l.length * gini(l) + r.length * gini(r)) / pts.length
      if (g < best) {
        best = g
        node.axis = axis
        node.at = at
      }
    }
  }
  if (node.axis && node.at !== undefined) {
    const { axis, at } = node
    node.yes = growTree(pts.filter((p) => p[axis] < at), depth - 1)
    node.no = growTree(pts.filter((p) => p[axis] >= at), depth - 1)
  }
  return node
}
export function treePredict(t: TreeNode, p: Pt): number {
  while (t.axis && t.yes && t.no) t = p[t.axis] < t.at! ? t.yes : t.no
  return t.c
}

/* ---------------- margin and principal direction ---------------- */

/** distance from the line (cos a)x + (sin a)y = d to the nearest point; negative when a point is on the wrong side */
export const margin = (pts: Labeled[], a: number, d: number) => Math.min(...pts.map((p) => (Math.cos(a) * p.x + Math.sin(a) * p.y - d) * (p.c ? 1 : -1)))

/** variance of the points along the direction `a` (radians) */
export function spread(pts: Pt[], a: number): number {
  const t = pts.map((p) => Math.cos(a) * p.x + Math.sin(a) * p.y)
  const m = t.reduce((x, y) => x + y, 0) / t.length
  return t.reduce((x, y) => x + (y - m) ** 2, 0) / t.length
}

/** [false-positive rate, true-positive rate] for every threshold, from "nobody" to "everybody" */
export function rocPoints(items: { score: number; y: number }[]): [number, number][] {
  const ts = [Infinity, ...items.map((i) => i.score).sort((a, b) => b - a)]
  return ts.map((t) => {
    const c = confusion(items, t)
    return [c.fp / (c.fp + c.tn), c.tp / (c.tp + c.fn)]
  })
}
export const auc = (r: [number, number][]) => r.reduce((s, p, i) => (i ? s + ((p[0] - r[i - 1][0]) * (p[1] + r[i - 1][1])) / 2 : 0), 0)
