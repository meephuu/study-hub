import { defineSubject } from '@/lib/content/subject'

export default defineSubject({
  id: 'toeic',
  title: 'TOEIC Listening & Reading',
  shortTitle: 'TOEIC L&R',
  type: 'skill',
  lang: 'th',
  colors: { band: '#ffe45c', name: '#a67c00', ink: '#7a5c00', inkDark: '#ffe45c' },
  goal: { label: 'Target 600+', score: 600, scale: { min: 10, max: 990 } },
  // no target date for now (Phu, 2026-12-20); add one here to get a countdown and a dated plan
  study: { minutesPerDay: 60, days: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat'] },
  modules: [
    { module: 'overview' },
    { module: 'flashcards' },
    { module: 'quiz' },
    { module: 'plan' },
    { module: 'summary', label: 'Guide' },
    { module: 'roadmap' },
    { module: 'links', label: 'Listening videos' },
  ],
  sources: [
    {
      id: 'ets-lr',
      title: 'About the TOEIC Listening and Reading Test',
      publisher: 'ETS',
      url: 'https://www.ets.org/toeic/about/listening-reading.html',
      checkedAt: '2026-12-20',
    },
  ],
  summary: { lessonsHeading: 'Guide', extrasHeading: 'Review' },
  style: { prose: 'highlighter' },
  sample: true,
})
