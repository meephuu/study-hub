import type { SubjectWidgets } from '@/lib/content/subject'
import { AxisLab, BroadcastLab } from './ArrayLabs'
import { BayesGrid, ChainRuleGraph, DotProductLab, GradientField, MatMulStepper, MatrixTransform, NormalLab, SlopeLab } from './MathLabs'
import { KMeansLab, KnnLab, MarginLab, PcaLab, PolyFitLab, ThresholdLab, TreeLab } from './ModelLabs'
import { CrossEntropyLab, DescentPathLab, GradientDescentLab, LineFitLab, SigmoidLab, SoftmaxLab } from './RegressionLabs'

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
  LineFitLab,
  GradientDescentLab,
  DescentPathLab,
  SigmoidLab,
  CrossEntropyLab,
  SoftmaxLab,
  PolyFitLab,
  ThresholdLab,
  KnnLab,
  TreeLab,
  MarginLab,
  KMeansLab,
  PcaLab,
}

/** Shown on /collection (Subject widgets). */
export const collection: SubjectWidgets['collection'] = [
  { name: 'DotProductLab', title: 'Dot product', note: 'Drag two vectors: dot product, angle and projection. Used in m1.' },
  { name: 'GradientField', title: 'Gradient on a contour map', note: 'Tap a point: uphill and downhill arrows. Used in m2.' },
  { name: 'BayesGrid', title: 'Bayes with 1,000 e-mails', note: 'Three sliders and a dot per e-mail. Used in m3.' },
  { name: 'BroadcastLab', title: 'Broadcasting', note: 'How NumPy stretches shapes, including the two classic traps. Used in p1.' },
  { name: 'GradientDescentLab', title: 'Walk down the loss', note: 'One weight, any learning rate: too small, good, too big, and a shallow valley. Used in c2.' },
  { name: 'SigmoidLab', title: 'From a line to a probability', note: 'Fit a sigmoid to pass / fail data and watch the loss. Used in c3.' },
  { name: 'PolyFitLab', title: 'Too simple, just right, too clever', note: 'Degree, regularization and data size against training and new-data error. Used in c4.' },
  { name: 'ThresholdLab', title: 'Move the threshold', note: 'Confusion matrix, precision, recall, F1 and ROC update as you drag. Used in c5.' },
  { name: 'KMeansLab', title: 'k-means, step by step', note: 'Two moves repeat until nothing changes; one start is unlucky. Used in c6.' },
]
