import { defineSubject } from '@/lib/content/subject'

/* Basics before three courses next semester (Phu, 2026-12-22): 2110571 Neural Network, 2110572 NLP Systems,
 * 2110446 Data Science and Data Engineering. Page plan and why each page is here: NOTES.md. */
export default defineSubject({
  id: 'ml',
  title: 'Machine Learning (ML)',
  shortTitle: 'ML',
  type: 'skill',
  lang: 'th',
  colors: { band: '#8fe3d4', name: '#0f7f72', ink: '#0b6b60', inkDark: '#8fe3d4' },
  goal: { label: 'Ready for next semester' },
  // no target date yet: add the first day of the semester here to get a countdown
  study: { minutesPerDay: 60, days: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat'] },
  modules: [
    { module: 'overview' },
    { module: 'summary', label: 'Lessons' },
    { module: 'quiz' },
    { module: 'flashcards' },
    { module: 'roadmap' },
    { module: 'links', label: 'Videos & links' },
  ],
  sources: [
    { id: 'google-intro-ml', title: 'Introduction to Machine Learning', publisher: 'Google for Developers', url: 'https://developers.google.com/machine-learning/intro-to-ml/what-is-ml', checkedAt: '2026-12-22' },
    { id: 'google-mlcc', title: 'Machine Learning Crash Course', publisher: 'Google for Developers', url: 'https://developers.google.com/machine-learning/crash-course', checkedAt: '2026-12-22' },
    { id: 'mml-book', title: 'Mathematics for Machine Learning', publisher: 'Cambridge University Press (Deisenroth, Faisal, Ong)', url: 'https://mml-book.github.io/', checkedAt: '2026-12-22', note: 'Free PDF for personal use. Section numbers are the ones in the PDF; explanations and examples here are our own.' },
    { id: 'numpy-docs', title: 'NumPy documentation', publisher: 'NumPy', url: 'https://numpy.org/doc/stable/', checkedAt: '2026-12-22' },
    { id: 'pandas-docs', title: 'pandas documentation', publisher: 'pandas', url: 'https://pandas.pydata.org/docs/', checkedAt: '2026-12-22' },
    { id: 'sklearn-docs', title: 'scikit-learn User Guide', publisher: 'scikit-learn', url: 'https://scikit-learn.org/stable/user_guide.html', checkedAt: '2026-12-22' },
    { id: 'd2l', title: 'Dive into Deep Learning', publisher: 'd2l.ai (Zhang, Lipton, Li, Smola)', url: 'https://d2l.ai/', checkedAt: '2026-12-22' },
    { id: 'cs231n', title: 'CS231n course notes', publisher: 'Stanford University', url: 'https://cs231n.github.io/', checkedAt: '2026-12-22' },
    { id: 'pytorch-tutorials', title: 'PyTorch Tutorials: Learn the Basics', publisher: 'PyTorch', url: 'https://docs.pytorch.org/tutorials/beginner/basics/intro.html', checkedAt: '2026-12-22' },
    { id: 'slp3', title: 'Speech and Language Processing (3rd ed. draft)', publisher: 'Jurafsky and Martin, Stanford University', url: 'https://web.stanford.edu/~jurafsky/slp3/', checkedAt: '2026-12-22' },
    { id: 'pythainlp', title: 'PyThaiNLP', publisher: 'PyThaiNLP', url: 'https://pythainlp.org/', checkedAt: '2026-12-22' },
  ],
  summary: { lessonsHeading: 'Lessons', extrasHeading: 'Reference' },
  style: { prose: 'highlighter' },
  widgets: () => import('./widgets'),
})
