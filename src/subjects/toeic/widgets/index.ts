import type { SubjectWidgets } from '@/lib/content/subject'
import { ClueFinder } from './ClueFinder'
import { SentenceSplitter } from './SentenceSplitter'
import { TenseTimeline } from './TenseTimeline'

/** TOEIC-only widgets, usable in this subject's chapters without an import. */
export const mdxComponents = { TenseTimeline, ClueFinder, SentenceSplitter }

/** Shown on /collection (Subject widgets). */
export const collection: SubjectWidgets['collection'] = [
  {
    name: 'TenseTimeline',
    title: 'Tense timeline',
    note: 'Clue word → where the action sits on a past / now / future line → the tense and its trap. Used in g3.',
    code: '<TenseTimeline />\n<TenseTimeline only="past,since,already" />',
  },
  {
    name: 'ClueFinder',
    title: 'Clue finder',
    note: 'Part 5 sentences: tap the word that decides the answer, then choose. Filter with topic = tense, connector, passive, agreement, form. Used in g7, g10, r5.',
    code: '<ClueFinder />\n<ClueFinder topic="connector" />',
  },
  {
    name: 'SentenceSplitter',
    title: 'Sentence splitter',
    note: 'Long sentences: tap the main verb, then the real subject; of …, who … and V3 phrases go grey with a label. Used in g2, g4.',
    code: '<SentenceSplitter />',
  },
]
