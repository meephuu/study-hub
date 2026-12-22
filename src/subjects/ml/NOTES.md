# Machine Learning – notes for content sessions

Type **skill**, content in **Thai** with English terms. Goal: the basics Phu needs before next semester's 2110571 Neural Network, 2110572 NLP Systems and 2110446 Data Science and Data Engineering.

## Phu's level (told in chat, 2026-12-22)

No machine learning yet. Python: medium. Calculus and linear algebra: studied before, partly forgotten → short refreshers with worked steps, not full courses.
Not known yet: the semester start date (goes in `targetDate`) and real study minutes (60 min Mon–Sat is copied from TOEIC).

## Rules

Cite a source for every ready chapter. Numbers in examples are made up, say so, and are computed and checked. The three courses' real syllabuses are not here yet: the course map must be checked against them.

## Page plan

Phu approved this list on 2026-12-22 and asked for many widgets and pictures. **All 20 pages are written** (2026-12-22). Each of the 16 lessons has a quiz with the same id as its chapter (lesson 0: `what-is-ml`), 8–9 questions. Decks: `ml-core-terms`, `ml-math`, `ml-models`, `ml-neural`, `ml-data-text`. Ids are permanent now.

| No | id | Title | What it covers |
|---|---|---|---|
| 1 | `m1-vectors-matrices` | Vectors and matrices | Refresher: dot product, matrix multiplication and shapes, only the parts ML uses |
| 2 | `m2-derivatives-gradients` | Derivatives and gradients | Refresher: slope, partial derivatives, the gradient and the chain rule |
| 3 | `m3-probability` | Probability for ML | Refresher: conditional probability, Bayes, mean and variance, and log |
| 4 | `p1-numpy-pandas` | NumPy and pandas | Array shapes, broadcasting, vectorised code, and loading and cleaning a table |
| 5 | `c1-linear-regression` | Linear regression | Fit a line, measure it with MSE, and go from one feature to many |
| 6 | `c2-gradient-descent` | Gradient descent | How a model improves itself, the learning rate, and an interactive loss curve to play with |
| 7 | `c3-logistic-regression` | Logistic regression | From a number to a probability: sigmoid, cross-entropy, softmax |
| 8 | `c4-overfitting` | Overfitting and regularization | Reading loss curves, cross-validation, L1/L2 and early stopping |
| 9 | `c5-evaluation` | Measuring a classifier | Confusion matrix, precision, recall, F1, and why accuracy can mislead |
| 10 | `c6-classic-models` | Classic models | k-NN, naive Bayes, trees and forests, SVM, k-means and PCA: the idea of each and when to use it |
| 11 | `d1-data-pipeline` | From raw data to a model | Cleaning, encoding, scaling and data leakage: the warm-up for Data Science and Data Engineering |
| 12 | `n1-perceptron` | The perceptron | One artificial neuron, its decision line, and why it cannot do XOR |
| 13 | `n2-backpropagation` | Neural networks and backpropagation | Layers, activation functions, and the chain rule worked through a tiny network by hand |
| 14 | `n3-pytorch` | Your first network in PyTorch | Tensors, autograd and the training loop, ending with handwritten digits |
| 15 | `t1-text-to-numbers` | Turning text into numbers | Tokens, bag of words, TF-IDF and word embeddings: the warm-up for NLP Systems |
| F | `formula-sheet` | Formula sheet | Every formula from the lessons on one page, with what each symbol means |
| P | `code-sheet` | Python cheat sheet | NumPy, pandas, scikit-learn and PyTorch snippets with array shapes |
| W | `playground` | Playground | All the interactive toys on one page: gradient descent, decision line, overfitting, threshold |
| M | `course-map` | Course map | Which lesson helps which topic in Neural Network, NLP Systems, and Data Science and Data Engineering |

## Chapter colours

Phu (2026-12-22): each lesson has its own accent, a gradient from the subject's blue-green to a pastel yellow-green (`accent: { band, ink }`, 16 even steps in OKLCH from `#8fe3d4` to `#e6f2a0`; inks `#0b6b60` to `#59610f`, all ≥ 6.4:1 on white). Reference pages keep the subject colour. In widgets draw data with `--def` / `--warn`, not next to `--ex` (close to the green accents).

## Widgets

`widgets/`: `calc.ts` (pure logic, tested), `kit.tsx` (canvas axes, chips, legend), `MathLabs` (m1–m3), `ArrayLabs` (p1), `RegressionLabs` (c1–c3), `ModelLabs` (c4–c6), `NeuralLabs` (n1–n3), `DataLabs` (d1, t1). The Playground page shows the 12 best together.

`digits-net.json` is a 64–32–10 network (2,410 rounded weights) for "Draw a digit". Trained offline in PyTorch on scikit-learn's bundled UCI digits plus simple generated strokes; 98% on 360 held-out real digits. `digits.ts` turns strokes into the same 8 × 8 counts.

## Before editing

- The app does not shuffle choices: spread the right answers over the four positions.
- Every Python block was run and its output compared (numpy 2.5, pandas 3.1, scikit-learn 1.10, torch 2.16). `python fragment` blocks were not run (PyThaiNLP is one).
- The embedding map in t1 is placed by hand and says so.
- 2110446 had no description, so its part of the course map is a guess from the course name. Check the map when the syllabuses arrive.
