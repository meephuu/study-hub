import type { SubjectWidgets } from '@/lib/content/subject'
import { AxisLab, BroadcastLab } from './ArrayLabs'
import { BayesGrid, ChainRuleGraph, DotProductLab, GradientField, MatMulStepper, MatrixTransform, NormalLab, SlopeLab } from './MathLabs'

/** ML-only widgets, usable in this subject's chapters without an import. */
export const mdxComponents = {
  DotProductLab,
  MatMulStepper,
  MatrixTransform,
  SlopeLab,
  GradientField,
  ChainRuleGraph,
  BayesGrid,
  NormalLab,
  AxisLab,
  BroadcastLab,
}

/** Shown on /collection (Subject widgets). */
export const collection: SubjectWidgets['collection'] = [
  { name: 'DotProductLab', title: 'Dot product', note: 'Drag two vectors: dot product, angle and projection. Used in m1.' },
  { name: 'GradientField', title: 'Gradient on a contour map', note: 'Tap a point: uphill and downhill arrows. Used in m2.' },
  { name: 'BayesGrid', title: 'Bayes with 1,000 e-mails', note: 'Three sliders and a dot per e-mail. Used in m3.' },
  { name: 'BroadcastLab', title: 'Broadcasting', note: 'How NumPy stretches shapes, including the two classic traps. Used in p1.' },
]
