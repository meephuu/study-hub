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
  ],
  summary: { lessonsHeading: 'Lessons', extrasHeading: 'Reference' },
  style: { prose: 'highlighter' },
})
