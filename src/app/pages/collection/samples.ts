/**
 * Sample data and copy-paste snippets for the collection page. The snippets follow the zod schemas in
 * `src/lib/content/schemas.ts`; keep them in step when a schema changes.
 */
import type { Card } from '@/lib/content/schemas'
import type { QuizQuestion, QuizSetData } from '@/modules/quiz/data'

/** An original practice question, already "rendered" (prompt / choices / explanation are HTML). */
export const SAMPLE_QUESTION: QuizQuestion = {
  id: 'collection-q1',
  prompt: '<p>Please send the signed contract ___ the end of the week.</p>',
  choices: ['by', 'until', 'since', 'during'],
  answer: [0],
  explanation:
    '<p><strong>by</strong> + a time = no later than that time, which fits a one-time action like <em>send</em>.</p><ul><li><em>until</em> is for something that goes on up to a time (<em>wait until Friday</em>), not a single action.</li><li><em>since</em> needs a starting point in the past and a perfect tense.</li><li><em>during</em> is for something that happens within a period, not a deadline.</li></ul>',
  tags: ['prepositions'],
  difficulty: 1,
  h: 'collection',
}

/** A three-row answer sheet (kind "answer-sheet"): the video asks the questions, the sheet only holds A–D. */
export const SAMPLE_SHEET: QuizSetData = {
  id: 'collection-sheet',
  title: 'Sample answer sheet',
  kind: 'answer-sheet',
  questions: [1, 2, 3].map((n, i) => ({
    id: `q${n}`,
    prompt: `<p>Question ${n}</p>`,
    choices: ['A', 'B', 'C', 'D'],
    answer: [[1, 2, 0][i]],
    explanation: `<p>The reason in our own words, written from the video's captions. Choice ${'BCA'[i]} matches what the speaker says.</p>`,
    tags: ['paraphrase'],
    media: { start: 36 + i * 25 },
    h: `collection-sheet-${n}`,
  })),
}

export const SAMPLE_CARD: Card = {
  id: 'invoice',
  front: 'invoice',
  back: 'a list of goods or services and how much must be paid for them',
  meaningTh: 'ใบแจ้งหนี้',
  pos: 'noun',
  ipa: '/ˈɪn.vɔɪs/',
  example: 'Please pay the **invoice** within 30 days.',
  exampleTh: 'กรุณาชำระใบแจ้งหนี้ภายใน 30 วัน',
}

export interface FileSnippet {
  id: string
  title: string
  path: string
  note: string
  lang: string
  code: string
}

export const FOLDER_TREE = `src/subjects/<id>/
  subject.config.ts      title, type, colours, goal or exam date, study time, modules, sources
  chapters/<id>.mdx      Summary chapters (file name = id)
  quiz/<id>.json         question sets
  decks/<id>.json        flashcard decks
  roadmap.json           stages and topics (Roadmap + Study plan)
  links.json             checked external links (Links section)
  assets/                pictures for chapters and questions
  widgets/index.ts       widgets only this subject uses (optional)
  retired.json           ids removed on purpose (optional)`

export const FILE_SNIPPETS: FileSnippet[] = [
  {
    id: 'config',
    title: 'Subject config',
    path: 'src/subjects/<id>/subject.config.ts',
    note: 'A course needs examDate + examLabel; a skill needs a goal and at least one source. The phone bottom bar shows the first four modules.',
    lang: 'ts',
    code: `import { defineSubject } from '@/lib/content/subject'

export default defineSubject({
  id: 'network',
  title: 'Computer Networks',
  shortTitle: 'Network',
  type: 'course',
  lang: 'th',
  colors: { band: '#c6f432', name: '#4d7c0f', ink: '#3f6212' },
  examDate: '2027-03-01',
  examLabel: 'Final',
  study: { minutesPerDay: 45, days: ['mon', 'tue', 'wed', 'thu', 'fri'] },
  modules: [
    { module: 'overview' },
    { module: 'summary', label: 'Summary' },
    { module: 'quiz' },
    { module: 'flashcards' },
    { module: 'plan' },
  ],
  sources: [{ id: 'slides', title: 'Lecture slides', note: 'course documents' }],
  style: { prose: 'highlighter' },
})`,
  },
  {
    id: 'chapter',
    title: 'Chapter',
    path: 'src/subjects/<id>/chapters/<chapter-id>.mdx',
    note: 'status: draft shows "Draft" in dev and "Coming soon" in a build. ## headings are numbered and listed in the menu by themselves.',
    lang: 'mdx',
    code: `---
id: 01-intro
no: 1
group: lesson
title: "Introduction to networks"
subtitle: Introduction
blurb: What a network is and how the layers fit together
sources: [{ ref: slides, at: "Lecture 1, slides 3-20" }]
minutes: 15
status: draft
---

Opening paragraph: the intuition first.

## First main idea

<Def>

...

</Def>

## Summary

| Idea | In one line |
|---|---|
| ... | ... |

<Tip>

Next chapter: ...

</Tip>

<QuizSet id="ch01" />`,
  },
  {
    id: 'quiz',
    title: 'Quiz set',
    path: 'src/subjects/<id>/quiz/<set-id>.json',
    note: 'answer = indexes into choices (several = several accepted). prompt, choices and explanation are Markdown with $math$. Explain why each wrong choice is wrong.',
    lang: 'json',
    code: `{
  "id": "ch01",
  "title": "Chapter 1 · Practice",
  "topic": "intro",
  "chapter": "01-intro",
  "status": "draft",
  "questions": [
    {
      "id": "q01",
      "prompt": "Which layer ...?",
      "choices": ["Physical", "Data link", "Network", "Transport"],
      "answer": [2],
      "explanation": "**Network** because ...\\n\\n- *Physical* ...\\n- *Data link* ...\\n- *Transport* ...",
      "tags": ["layers"],
      "difficulty": 1
    }
  ]
}`,
  },
  {
    id: 'deck',
    title: 'Flashcard deck',
    path: 'src/subjects/<id>/decks/<deck-id>.json',
    note: 'newPerDay overrides the subject default for this deck. pos is one of noun, verb, adjective, adverb, preposition, conjunction, phrase, phrasal-verb, collocation.',
    lang: 'json',
    code: `{
  "id": "vocab-finance",
  "title": "Finance words",
  "lang": "en",
  "newPerDay": 15,
  "tags": ["vocab"],
  "cards": [
    {
      "id": "invoice",
      "front": "invoice",
      "back": "a list of goods or services and how much must be paid for them",
      "meaningTh": "ใบแจ้งหนี้",
      "pos": "noun",
      "ipa": "/ˈɪn.vɔɪs/",
      "example": "Please pay the **invoice** within 30 days.",
      "exampleTh": "กรุณาชำระใบแจ้งหนี้ภายใน 30 วัน"
    }
  ]
}`,
  },
  {
    id: 'roadmap',
    title: 'Roadmap',
    path: 'src/subjects/<id>/roadmap.json',
    note: 'A topic is done when all its links are met: chapter read, quiz at minScore (default 0.8), deck learned share (default 0.9), link opened. hours sizes the Study plan.',
    lang: 'json',
    code: `{
  "stages": [
    {
      "id": "s1-basics",
      "title": "Basics",
      "goal": "Know the layers and pass the first set",
      "topics": [
        {
          "id": "layers",
          "title": "The layer model",
          "hours": 1,
          "links": [{ "chapter": "01-intro" }, { "quiz": "ch01", "minScore": 0.8 }]
        },
        {
          "id": "words",
          "title": "Key words",
          "hours": 0.5,
          "links": [{ "deck": "vocab-finance", "learned": 0.9 }, { "link": "intro-video" }]
        }
      ]
    }
  ]
}`,
  },
  {
    id: 'links',
    title: 'Links',
    path: 'src/subjects/<id>/links.json',
    note: 'Open every link and check it plays and matches the title before adding it; checkedAt is required. All the rest is optional: with sections, every link needs a section id; youtube plays the video inside the site on /:subject/links/:id; quiz shows that set beside it (kind "answer-sheet" for practice-test videos).',
    lang: 'json',
    code: `{
  "sections": [
    { "id": "part1", "title": "Part 1 · Photographs", "short": "Part 1", "intro": "**Markdown** strategy block, folded", "tags": ["part1"] }
  ],
  "tags": [{ "id": "thai", "label": "In Thai" }],
  "links": [
    {
      "id": "part1-test-1",
      "title": "Part 1 practice · Test 1",
      "url": "https://www.youtube.com/watch?v=...",
      "kind": "youtube",
      "section": "part1",
      "youtube": { "id": "..." },
      "quiz": "listening-part1-test-1",
      "minutes": 8,
      "checkedAt": "2026-12-21",
      "channel": "..."
    }
  ]
}`,
  },
  {
    id: 'widgets',
    title: 'Subject widgets',
    path: 'src/subjects/<id>/widgets/index.ts',
    note: 'Build a widget from the Widget kit, export it here, and add widgets: () => import(\'./widgets\') to the subject config. Entries in collection appear under Subject widgets on this page.',
    lang: 'ts',
    code: `import type { SubjectWidgets } from '@/lib/content/subject'
import { MyWidget } from './MyWidget'

/** usable in this subject's chapters as <MyWidget /> */
export const mdxComponents = { MyWidget }

/** shown on /collection */
export const collection: SubjectWidgets['collection'] = [
  { name: 'MyWidget', title: 'My widget', note: 'What it shows', code: '<MyWidget />' },
]`,
  },
  {
    id: 'retired',
    title: 'Retired ids',
    path: 'src/subjects/<id>/retired.json',
    note: 'Ids are forever. To remove one, list it here; never reuse it.',
    lang: 'json',
    code: `{
  "retired": [
    { "id": "question:ch01/q03", "at": "2026-12-21", "why": "two answers were correct" }
  ]
}`,
  },
]
