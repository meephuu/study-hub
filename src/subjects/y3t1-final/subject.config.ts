import { defineSubject } from '@/lib/content/subject'

/* Year 3, term 1 finals (Phu, 2026-12-21): the five summary sites built from exam-summary-template, as one
 * subject whose only section is the list of sites. Exam dates from Phu's task list, date only (no times). */
export default defineSubject({
  id: 'y3t1-final',
  title: 'Year-3 Term-1 Final Exam',
  shortTitle: 'Y3T1 Final',
  type: 'course',
  lang: 'th',
  colors: { band: '#cdb8ff', name: '#6a4bc4', ink: '#553aa8', inkDark: '#cdb8ff' },
  // the last final (Fin Plan Life); each site's own exam day is in links.json
  examDate: '2026-12-04',
  examLabel: 'Final',
  study: { minutesPerDay: 60, days: ['mon', 'tue', 'wed', 'thu', 'fri'] },
  modules: [{ module: 'links', label: 'Summary sites' }],
  sources: [],
})
