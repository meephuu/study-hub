import { defineSubject } from '@/lib/content/subject'

export default defineSubject({
  id: 'toeic',
  title: 'TOEIC Listening & Reading',
  shortTitle: 'TOEIC',
  type: 'skill',
  lang: 'th',
  colors: { band: '#ffe45c', name: '#a67c00', ink: '#7a5c00', inkDark: '#ffe45c' },
  goal: { label: 'Target 600+', score: 600, scale: { min: 10, max: 990 } },
  // no target date for now (Phu, 2026-12-20); add one here to get a countdown and a dated plan
  study: { minutesPerDay: 60, days: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat'] },
  modules: [
    { module: 'overview' },
    { module: 'summary', label: 'Guide' },
    { module: 'flashcards' },
    { module: 'quiz' },
    { module: 'roadmap' },
    { module: 'plan' },
    { module: 'links', label: 'Listening videos' },
  ],
  sources: [
    {
      id: 'ets-lr',
      title: 'About the TOEIC Listening and Reading Test',
      publisher: 'ETS',
      url: 'https://www.ets.org/toeic/about/listening-reading.html',
      checkedAt: '2026-12-21',
    },
    {
      id: 'ets-handbook',
      title: 'Examinee Handbook: TOEIC Listening & Reading Tests, Paper Delivered',
      publisher: 'ETS',
      url: 'https://www.ets.org/content/dam/ets-org/pdfs/toeic/toeic-listening-reading-test-examinee-handbook.pdf',
      checkedAt: '2026-12-21',
      note: 'Copyright 2025. Page numbers are the printed page numbers of the handbook.',
    },
    {
      id: 'cambridge-grammar',
      title: 'English Grammar Today',
      publisher: 'Cambridge Dictionary (Cambridge University Press)',
      url: 'https://dictionary.cambridge.org/grammar/british-grammar/',
      checkedAt: '2026-12-21',
      note: 'General grammar reference. The page "Past simple or present perfect?" was opened and read on 2026-12-21; other topic pages were not opened one by one (the site blocks automated checks).',
    },
  ],
  summary: { lessonsHeading: 'Guide', extrasHeading: 'Review' },
  style: { prose: 'highlighter' },
  widgets: () => import('./widgets'),
})
