import { describe, expect, it } from 'vitest'
import { assetExists, checkSubject, idsFromFiles, lostIds, mdxTags, type SubjectFiles } from './check'

const config = {
  id: 'demo',
  title: 'Demo subject',
  shortTitle: 'Demo',
  type: 'skill',
  lang: 'en',
  colors: { band: '#ffe45c', name: '#a67c00', ink: '#7a5c00' },
  goal: { label: 'Pass' },
  study: { minutesPerDay: 30, days: ['mon'] },
  modules: [{ module: 'overview' }, { module: 'quiz' }],
  sources: [{ id: 'src', title: 'A source' }],
}

const chapter = (body = 'Hello', fm = '') => `---
id: intro
no: 1
group: lesson
title: Intro
subtitle: Intro
minutes: 5
status: ready
sources: [{ ref: src }]
${fm}---

${body}
`

const set = (q: object) => JSON.stringify({ id: 'set-1', title: 'Set 1', questions: [{ id: 'q01', prompt: 'p', choices: ['a', 'b'], answer: [0], explanation: 'e', ...q }] })

const subject = (over: Partial<SubjectFiles> = {}): SubjectFiles => ({
  id: 'demo',
  config,
  chapters: { intro: chapter() },
  quiz: { 'set-1': set({}) },
  decks: {},
  assets: ['pics/slide-3.png'],
  widgetNames: [],
  ...over,
})

const SHARED = ['Def', 'Tip', 'Figure']
const messages = (s: SubjectFiles) => checkSubject(s, SHARED).errors.map((e) => `${e.file} › ${e.path}: ${e.message}`)

describe('checkSubject', () => {
  it('accepts a valid subject and builds its index', () => {
    const r = checkSubject(subject(), SHARED)
    expect(r.errors).toEqual([])
    expect(r.index?.chapters.map((c) => c.id)).toEqual(['intro'])
    expect(r.index?.quiz[0]).toMatchObject({ id: 'set-1', questions: 1, questionIds: ['q01'] })
    expect([...r.ids].sort()).toEqual(['chapter:intro', 'question:set-1/q01', 'quiz:set-1'])
  })

  it('reports broken JSON with the file name', () => {
    expect(messages(subject({ quiz: { 'set-1': '{ "id": ' } }))[0]).toMatch(/^demo\/quiz\/set-1\.json › \(file\): not valid JSON/)
  })

  it('reports an answer index outside the choices', () => {
    expect(messages(subject({ quiz: { 'set-1': set({ answer: [2] }) } }))).toContain('demo/quiz/set-1.json › questions[0].answer: index 2 is outside choices (2)')
  })

  it('requires an explanation', () => {
    const bad = JSON.stringify({ id: 'set-1', title: 'x', questions: [{ id: 'q01', prompt: 'p', choices: ['a', 'b'], answer: [0] }] })
    expect(messages(subject({ quiz: { 'set-1': bad } })).some((m) => m.includes('questions[0].explanation'))).toBe(true)
  })

  it('rejects unknown MDX components but allows shared ones, widgets, code and math', () => {
    const body = '<Def>\n\nok\n\n</Def>\n\n`<Fake>` and $a<B$\n\n```\n<AlsoFake />\n```\n\n<SubnetCalc />\n\n<Mystery x="1" />'
    const errs = messages(subject({ chapters: { intro: chapter(body) }, widgetNames: ['SubnetCalc'] }))
    expect(errs).toHaveLength(1)
    expect(errs[0]).toMatch(/<Mystery> is not a shared component/)
    expect(errs[0]).toMatch(/line 26/)
  })

  it('checks Figure files and source refs', () => {
    const body = '<Figure src="slide-3" />\n\n<Figure src="missing.png" />'
    const errs = messages(subject({ chapters: { intro: chapter(body).replace('ref: src', 'ref: nope') } }))
    expect(errs.some((e) => e.includes('"missing.png" is not in demo/assets/'))).toBe(true)
    expect(errs.some((e) => e.includes('slide-3'))).toBe(false)
    expect(errs.some((e) => e.includes('"nope" is not one of the subject\'s sources'))).toBe(true)
  })

  it('needs the id to match the file name', () => {
    expect(messages(subject({ chapters: { other: chapter() } }))).toContain('demo/chapters/other.mdx › frontmatter.id: "intro" must equal the file name "other"')
  })

  it('checks roadmap references', () => {
    const roadmap = JSON.stringify({ stages: [{ id: 's1', title: 'S', topics: [{ id: 't1', title: 'T', hours: 1, links: [{ chapter: 'intro' }, { deck: 'nope' }] }] }] })
    expect(messages(subject({ roadmap }))).toEqual(['demo/roadmap.json › stages[0].topics[0].links[1]: deck "nope" does not exist in demo'])
  })

  it('rejects an invalid config', () => {
    const errs = messages(subject({ config: { ...config, type: 'course' } }))
    expect(errs.some((e) => e.includes('examDate'))).toBe(true)
  })

  it('warns about the same card front in two decks', () => {
    const deck = (id: string) => JSON.stringify({ id, title: id, lang: 'en', cards: [{ id: 'agenda', front: 'Agenda', back: 'b' }] })
    const r = checkSubject(subject({ decks: { a: deck('a'), b: deck('b') } }), SHARED)
    expect(r.errors).toEqual([])
    expect(r.warnings.map((w) => w.message)).toContain('"Agenda" is also a card in a/agenda')
  })
})

describe('links', () => {
  const link = (over: object = {}) => ({ id: 'v1', title: 'Video', url: 'https://www.youtube.com/watch?v=abcdefghijk', kind: 'youtube', checkedAt: '2026-12-21', ...over })
  const links = (ls: object[], extra: object = {}) => JSON.stringify({ ...extra, links: ls })

  it('accepts a youtube link with a quiz and sections, and renders the intro', () => {
    const r = checkSubject(
      subject({ links: links([link({ youtube: { id: 'abcdefghijk' }, quiz: 'set-1', section: 'p1', tags: ['full-test'] })], { sections: [{ id: 'p1', title: 'Part 1', intro: '**Bold**' }] }) }),
      SHARED,
    )
    expect(r.errors).toEqual([])
    expect(r.index?.links[0]).toMatchObject({ youtube: { id: 'abcdefghijk' }, quiz: 'set-1', tags: ['full-test'] })
    expect(r.index?.linkSections[0].introHtml).toBe('<p><strong>Bold</strong></p>')
  })

  it('needs the quiz to exist', () => {
    expect(messages(subject({ links: links([link({ youtube: { id: 'abcdefghijk' }, quiz: 'nope' })]) }))).toContain('demo/links.json › links[0].quiz: "nope" is not a quiz set of demo')
  })

  it('needs youtube.id to match the url', () => {
    expect(messages(subject({ links: links([link({ youtube: { id: 'zzzzzzzzzzz' } })]) }))).toContain(
      'demo/links.json › links[0].youtube.id: "zzzzzzzzzzz" does not match the url (video id "abcdefghijk")',
    )
    const site = link({ url: 'https://example.com/', youtube: { id: 'abcdefghijk' } })
    expect(messages(subject({ links: links([site]) }))).toContain('demo/links.json › links[0].youtube.id: "abcdefghijk" does not match the url (not a YouTube video url)')
  })

  it('needs a known section once sections exist', () => {
    const sections = { sections: [{ id: 'p1', title: 'Part 1' }] }
    expect(messages(subject({ links: links([link({ section: 'p9' })], sections) }))).toContain('demo/links.json › links[0].section: "p9" is not a section id (p1)')
    expect(messages(subject({ links: links([link()], sections) })).some((m) => m.includes('links[0].section: missing'))).toBe(true)
    // without sections, section stays a free heading (Y3T1 Final)
    expect(messages(subject({ links: links([link({ section: 'Anything' })]) }))).toEqual([])
  })

  it('checks tags against the tag list and section tags', () => {
    const extra = { tags: [{ id: 'full-test', label: 'Full tests' }], sections: [{ id: 'p1', title: 'P1', tags: ['part1'] }] }
    const ok = link({ section: 'p1', tags: ['full-test', 'part1'] })
    expect(messages(subject({ links: links([ok], extra) }))).toEqual([])
    expect(messages(subject({ links: links([link({ section: 'p1', tags: ['other'] })], extra) }))).toContain('demo/links.json › links[0].tags[0]: "other" is not in tags[] or a section\'s tags')
  })

  it('still needs checkedAt on every link', () => {
    const { checkedAt: _, ...bare } = link()
    void _
    expect(messages(subject({ links: links([bare]) })).some((m) => m.includes('links[0].checkedAt'))).toBe(true)
  })

  it('checks the set video against the link video', () => {
    const sheet = JSON.stringify({ id: 'set-1', title: 'S', kind: 'answer-sheet', media: { youtube: 'xxxxxxxxxxx' }, questions: [{ id: 'q01', prompt: 'Question 1', choices: ['A', 'B', 'C'], answer: [1], explanation: 'e', media: { start: 10 } }] })
    expect(messages(subject({ quiz: { 'set-1': sheet }, links: links([link({ youtube: { id: 'abcdefghijk' }, quiz: 'set-1' })]) }))).toContain(
      'demo/links.json › links[0].quiz: set "set-1" plays video "xxxxxxxxxxx", this link plays "abcdefghijk"',
    )
  })

  it('warns when an answer-sheet row has no start time', () => {
    const sheet = JSON.stringify({ id: 'set-1', title: 'S', kind: 'answer-sheet', questions: [{ id: 'q01', prompt: 'Question 1', choices: ['A', 'B'], answer: [1], explanation: 'e' }] })
    const r = checkSubject(subject({ quiz: { 'set-1': sheet } }), SHARED)
    expect(r.errors).toEqual([])
    expect(r.warnings.map((w) => w.path)).toContain('questions[0].media.start')
  })
})

describe('id stability', () => {
  const before = idsFromFiles({ 'chapters/intro.mdx': chapter(), 'quiz/set-1.json': set({}) })

  it('reads ids from old files', () => {
    expect([...before].sort()).toEqual(['chapter:intro', 'question:set-1/q01', 'quiz:set-1'])
  })

  it('finds ids that disappeared, unless retired', () => {
    const now = new Set(['chapter:intro', 'quiz:set-1'])
    expect(lostIds(before, now, undefined)).toEqual(['question:set-1/q01'])
    const retired = JSON.stringify({ retired: [{ id: 'question:set-1/q01', at: '2026-12-20', why: 'duplicate' }] })
    expect(lostIds(before, now, retired)).toEqual([])
  })

  it('treats a used retired id as an error', () => {
    const retired = JSON.stringify({ retired: [{ id: 'quiz:set-1', at: '2026-12-20', why: 'x' }] })
    expect(messages(subject({ retired }))).toContain('demo/retired.json › retired[0].id: "quiz:set-1" is retired but still used: retired ids are never reused')
  })
})

describe('helpers', () => {
  it('finds tags with line numbers', () => {
    expect(mdxTags('a\n<Tip>\n\n</Tip>')).toEqual([{ name: 'Tip', line: 2 }])
  })
  it('matches assets like Figure does', () => {
    expect(assetExists(['slides/l3.jpg'], 'l3')).toBe(true)
    expect(assetExists(['slides/l3.jpg'], 'slides/l3')).toBe(true)
    expect(assetExists(['slides/l3.jpg'], 'l4')).toBe(false)
  })
})
