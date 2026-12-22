import { describe, expect, it } from 'vitest'
import { auc, growTree, margin, rocPoints, spread, treePredict, assign, bce, broadcast, confusion, cosine, fitLine, gradLine, matMul, metrics, moveCenters, mseLine, nearest, perceptronStep, polyFit, polyMse, SmallNet, softmax, tfIdf, tinyPass, tinyUpdate, fires, vote, words, type Labeled } from './calc'
import { readDigit, SAMPLES, toCells } from './digits'

const study = [
  { x: 1, y: 52 },
  { x: 2, y: 58 },
  { x: 3, y: 71 },
  { x: 4, y: 79 },
]
const xor: Labeled[] = [
  { x: -1, y: -1, c: 0 },
  { x: 1, y: 1, c: 0 },
  { x: -1, y: 1, c: 1 },
  { x: 1, y: -1, c: 1 },
]

describe('ML widget maths', () => {
  it('multiplies matrices and refuses wrong shapes', () => {
    expect(matMul([[1, 0, 2], [3, 1, 0]], [[2, 1], [0, 4], [1, 3]])).toEqual([[4, 7], [6, 7]])
    expect(matMul([[1, 2, 3]], [[1, 2, 3]])).toBeNull()
  })
  it('broadcasts like NumPy', () => {
    expect(broadcast([3, 4], [4])).toEqual([3, 4])
    expect(broadcast([3, 1], [4])).toEqual([3, 4])
    expect(broadcast([3, 4], [3])).toBeNull()
    expect(broadcast([3, 4], [])).toEqual([3, 4])
  })
  it('matches the numbers in lesson 0 and c1', () => {
    expect(mseLine(study, 7, 50)).toBe(15.5)
    expect(mseLine(study, 10, 40)).toBe(2.5)
    const [w, b] = fitLine(study)
    expect(w).toBeCloseTo(9.4)
    expect(b).toBeCloseTo(41.5)
    expect(gradLine(study, w, b).every((g) => Math.abs(g) < 1e-9)).toBe(true)
  })
  it('a higher degree never fits the training points worse', () => {
    const e = [1, 2, 3].map((d) => polyMse(polyFit(study.map((p) => ({ x: p.x / 4, y: p.y })), d), study.map((p) => ({ x: p.x / 4, y: p.y }))))
    expect(e[0]).toBeGreaterThanOrEqual(e[1])
    expect(e[2]).toBeLessThan(1e-3)
  })
  it('softmax sums to 1 and cross-entropy punishes confident mistakes', () => {
    expect(softmax([2, 1, 0]).reduce((a, b) => a + b)).toBeCloseTo(1)
    expect(bce(1, 0.9)).toBeCloseTo(0.105, 3)
    expect(bce(1, 0.1)).toBeCloseTo(2.303, 3)
  })
  it('counts a confusion matrix', () => {
    const c = confusion([{ score: 0.9, y: 1 }, { score: 0.6, y: 0 }, { score: 0.4, y: 1 }, { score: 0.1, y: 0 }], 0.5)
    expect(c).toEqual({ tp: 1, fp: 1, fn: 1, tn: 1 })
    expect(metrics(c)).toEqual({ accuracy: 0.5, precision: 0.5, recall: 0.5, f1: 0.5 })
  })
  it('k-NN votes and k-means moves', () => {
    const pts = [{ x: 0, y: 0, c: 0 }, { x: 1, y: 0, c: 0 }, { x: 5, y: 5, c: 1 }]
    expect(vote(pts, nearest(pts, { x: 0.4, y: 0 }, 3))).toBe(0)
    const who = assign(pts, [{ x: 0, y: 1 }, { x: 4, y: 4 }])
    expect(who).toEqual([0, 0, 1])
    expect(moveCenters(pts, [{ x: 0, y: 1 }, { x: 4, y: 4 }], who)).toEqual([{ x: 0.5, y: 0 }, { x: 5, y: 5 }])
  })
  it('the perceptron learns AND but not XOR', () => {
    const run = (data: Labeled[]) => {
      let n = { w1: 0, w2: 0, b: 0 }
      for (let e = 0; e < 200; e++) for (const p of data) n = perceptronStep(n, p, 0.1)
      return data.filter((p) => fires(n, p) === p.c).length
    }
    expect(run(xor.map((p) => ({ ...p, c: p.x > 0 && p.y > 0 ? 1 : 0 })))).toBe(4)
    expect(run(xor)).toBeLessThan(4)
  })
  it('backpropagation on the lesson n2 network', () => {
    const n = { w1: 0.5, b1: 1, w2: 1.5, b2: 0 }
    const g = tinyPass(n, 2, 5)
    expect([g.z, g.h, g.yhat, g.loss]).toEqual([2, 2, 3, 4])
    expect([g.dY, g.dW2, g.dB2, g.dH, g.dZ, g.dW1, g.dB1]).toEqual([-4, -8, -4, -6, -6, -12, -6])
    expect(tinyPass(tinyUpdate(n, 2, 5, 0.01), 2, 5).loss).toBeCloseTo(1.758, 3)
  })
  it('SmallNet: gradient matches finite differences, and it learns XOR', () => {
    const net = new SmallNet(3, 4)
    const g = net.gradient(xor)
    g.forEach((v, i) => {
      const keep = net.p[i]
      net.p[i] = keep + 1e-5
      const up = net.loss(xor)
      net.p[i] = keep - 1e-5
      const down = net.loss(xor)
      net.p[i] = keep
      expect(v).toBeCloseTo((up - down) / 2e-5, 6)
    })
    const big = new SmallNet(4, 2)
    for (let i = 0; i < 400; i++) big.step(xor)
    expect(big.accuracy(xor)).toBe(1)
  })
  it('trees: one question separates two sides', () => {
    const side: Labeled[] = [{ x: 0, y: 0, c: 0 }, { x: 1, y: 5, c: 0 }, { x: 3, y: 1, c: 1 }, { x: 4, y: 4, c: 1 }]
    expect(growTree(side, 1)).toMatchObject({ axis: 'x', at: 2 })
    expect(side.every((p) => treePredict(growTree(side, 1), p) === p.c)).toBe(true)
  })
  it('margin, spread and AUC', () => {
    const two: Labeled[] = [{ x: -2, y: 0, c: 0 }, { x: 2, y: 0, c: 1 }]
    expect(margin(two, 0, 0)).toBe(2)
    expect(margin(two, Math.PI, 0)).toBeLessThan(0)
    expect(spread(two, 0)).toBe(4)
    expect(auc(rocPoints([{ score: 0.9, y: 1 }, { score: 0.2, y: 0 }]))).toBe(1)
    expect(auc(rocPoints([{ score: 0.9, y: 1 }, { score: 0.8, y: 0 }, { score: 0.7, y: 1 }, { score: 0.1, y: 0 }]))).toBeCloseTo(0.75)
  })
  it('tokenises and weighs words', () => {
    expect(words("Don't stop, NLP!")).toEqual(["don't", 'stop', 'nlp'])
    const t = tfIdf(['the cat', 'the dog'])
    expect(t.vocab).toEqual(['cat', 'dog', 'the'])
    expect(t.idf[2]).toBe(0)
    expect(cosine(t.tfidf[0], t.tfidf[1])).toBe(0)
  })
})

describe('digit reader', () => {
  const line = (...p: number[][]) => p.map(([x, y]) => ({ x, y }))
  const round = (cx: number, cy: number, rx: number, ry: number) => Array.from({ length: 25 }, (_, i) => ({ x: cx + rx * Math.sin((i / 24) * 2 * Math.PI), y: cy - ry * Math.cos((i / 24) * 2 * Math.PI) }))
  const best = (p: number[]) => p.indexOf(Math.max(...p))
  it('reads the stored examples', () => {
    expect(SAMPLES.filter((c, d) => best(readDigit(c)) === d).length).toBeGreaterThanOrEqual(9)
  })
  it.each([
    [0, [round(50, 50, 22, 32)]],
    [1, [line([42, 25], [52, 15], [52, 85])]],
    [2, [line([28, 32], [35, 18], [52, 14], [67, 22], [66, 40], [48, 60], [28, 84], [72, 84])]],
    [3, [line([30, 18], [50, 14], [66, 24], [62, 42], [46, 49], [64, 56], [68, 74], [50, 86], [30, 80])]],
    [4, [line([45, 14], [25, 58], [72, 58]), line([58, 38], [55, 88])]],
    [5, [line([68, 15], [36, 15], [33, 45], [52, 41], [67, 54], [64, 76], [47, 86], [29, 80])]],
    [6, [line([60, 14], [40, 34], [31, 60], [38, 82], [56, 84], [66, 68], [56, 53], [38, 58], [32, 68])]],
    [7, [line([28, 16], [70, 16], [52, 50], [42, 86])]],
    [8, [round(50, 31, 15, 16), round(50, 67, 18, 19)]],
    [9, [round(48, 33, 17, 18), line([65, 33], [63, 60], [50, 86])]],
  ])('reads a hand-drawn %i', (d, strokes) => {
    expect(best(readDigit(toCells(strokes)))).toBe(d)
  })
})
