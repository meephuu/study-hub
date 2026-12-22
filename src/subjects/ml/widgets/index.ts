import type { SubjectWidgets } from '@/lib/content/subject'
import { AxisLab, BroadcastLab } from './ArrayLabs'
import { BayesGrid, ChainRuleGraph, DotProductLab, GradientField, MatMulStepper, MatrixTransform, NormalLab, SlopeLab } from './MathLabs'
import { EmbeddingMap, NextWordLab, ScalingLab, TfIdfLab, TokenizerLab } from './DataLabs'
import { KMeansLab, KnnLab, MarginLab, PcaLab, PolyFitLab, ThresholdLab, TreeLab } from './ModelLabs'
import { ActivationLab, BackpropStepper, DigitLab, PerceptronLab, TinyNetLab, TrainingLoopStepper, XorLab } from './NeuralLabs'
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
  PerceptronLab,
  XorLab,
  ActivationLab,
  BackpropStepper,
  TinyNetLab,
  TrainingLoopStepper,
  DigitLab,
  ScalingLab,
  TokenizerLab,
  TfIdfLab,
  EmbeddingMap,
  NextWordLab,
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
  { name: 'BackpropStepper', title: 'Backpropagation, one step at a time', note: 'Values forward, slopes back, through a network with four numbers. Used in n2.' },
  { name: 'TinyNetLab', title: 'Train a real network here', note: 'A small network trained in the browser; hidden neurons add bends. Used in n2.' },
  { name: 'DigitLab', title: 'Draw a digit, the network reads it', note: 'A 64–32–10 network trained on the UCI digits. Used in n3.' },
  { name: 'ScalingLab', title: 'Who is really close?', note: 'k-NN neighbours before and after scaling. Used in d1.' },
  { name: 'NextWordLab', title: 'A tiny language model', note: 'Bigram counts, sampling and temperature. Used in t1.' },
]
