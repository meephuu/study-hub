import { useEffect, useRef, useState, type ComponentType } from 'react'
import { CalloutLegend } from '@/components/content/Callout'
import { mdxComponents } from '@/components/content/mdxComponents'
import { FloatingPanel } from '@/components/panel/FloatingPanel'
import { EXAMPLE_TAB } from '@/components/panel/exampleTab'
import { VideoPlayer, type VideoPlayerHandle } from '@/components/media/VideoPlayer'
import { Button } from '@/components/ui/Button'
import { Icon, type IconName } from '@/components/ui/Icon'
import { Sheet } from '@/components/ui/Sheet'
import { Countdown, EmptyState, IndexTab, Mark, ProgressMeter, SubjectName } from '@/components/ui/SubjectBits'
import { indexOf } from '@/lib/content/contentIndex'
import { SUBJECTS } from '@/lib/content/registry'
import type { SubjectConfig, SubjectWidgets } from '@/lib/content/subject'
import { addDays, today } from '@/lib/dates'
import { CardBack, CardFront } from '@/modules/flashcards/CardFace'
import { LinkCard, type LinkItem } from '@/modules/links/LinkCard'
import fc from '@/modules/flashcards/Flashcards.module.css'
import { AnswerSheet } from '@/modules/quiz/AnswerSheet'
import { QuestionCard } from '@/modules/quiz/QuestionCard'
import { useQuizRecords } from '@/modules/quiz/SetBody'
import type { Status } from '@/modules/quiz/data'
import { sectionsOf } from '@/modules/registry'
import { useSubjectsProgress } from '@/modules/stats'
import { SubjectCard } from '../Home'
import { currentScheme } from '@/styles/themes'
import { usePageTitle } from '../../title'
import Content from './content.mdx'
import { CopyPre, Demo, Item, Snippet } from './parts'
import { FILE_SNIPPETS, FOLDER_TREE, SAMPLE_CARD, SAMPLE_QUESTION, SAMPLE_SHEET } from './samples'
import s from './Collection.module.css'

const PARTS = [
  { id: 'pages', title: 'Page templates' },
  { id: 'tools', title: 'Study tools' },
  { id: 'ui', title: 'App UI' },
  { id: 'content', title: 'Chapter components' },
  { id: 'widgets', title: 'Subject widgets' },
  { id: 'files', title: 'Content files' },
] as const

/** /collection: every shared component live, the page templates with an example of each, and content-file snippets. */
export function Collection() {
  usePageTitle('Collection')
  return (
    <div className={s.page}>
      <h1 className={s.h1}>Collection</h1>
      <p className={s.lead}>
        Every shared component and page template in one place, with the code to use it. Check a change here in light and dark, at desktop and phone width.
      </p>
      <nav className={s.chips} aria-label="Collection parts">
        {PARTS.map((p) => (
          <a key={p.id} href={`#${p.id}`}>
            {p.title}
          </a>
        ))}
      </nav>

      <section id="pages" className={s.part}>
        <h2 className={s.h2}>Page templates</h2>
        <PageTemplates />
      </section>

      <section id="tools" className={s.part}>
        <h2 className={s.h2}>Study tools</h2>
        <StudyTools />
      </section>

      <section id="ui" className={s.part}>
        <h2 className={s.h2}>App UI</h2>
        <UiParts />
      </section>

      <section id="content" className={s.part}>
        <h2 className={s.h2}>Chapter components</h2>
        <p className={s.note}>
          Every box a chapter can use, shown live, with the MDX to write under it. In a chapter these need no import. Leave a blank line inside each component and never
          indent with spaces.
        </p>
        <CalloutLegend />
        <div className={s.grid} style={{ marginTop: 16 }}>
          <Content components={{ ...mdxComponents, pre: CopyPre, Item }} />
        </div>
      </section>

      <section id="widgets" className={s.part}>
        <h2 className={s.h2}>Subject widgets</h2>
        <p className={s.note}>
          Widgets that only one subject uses, from its <code>widgets/</code> folder. Write them in that subject's chapters with the MDX under each one; other subjects
          can't use them.
        </p>
        <SubjectWidgetsPart />
      </section>

      <section id="files" className={s.part}>
        <h2 className={s.h2}>Content files</h2>
        <p className={s.note}>
          A subject is one folder. Copy a file below, change the ids and text, then run <code>npm run validate</code>: it checks every file against its schema and the
          links between them.
        </p>
        <div className={s.grid}>
          <Demo title="Folder layout" where="src/subjects/<id>/">
            <Snippet code={FOLDER_TREE} />
          </Demo>
          {FILE_SNIPPETS.map((f) => (
            <Demo key={f.id} title={f.title} where={f.path} note={f.note}>
              <Snippet code={f.code} label={f.lang} />
            </Demo>
          ))}
        </div>
      </section>

      <FloatingPanel title="Reference" buttonLabel="Tables" tabs={[EXAMPLE_TAB, { ...EXAMPLE_TAB, id: 'second', label: 'Second tab' }]} />
    </div>
  )
}

const ICONS: IconName[] = ['home', 'overview', 'cards', 'quiz', 'plan', 'guide', 'roadmap', 'links', 'more', 'menu', 'search', 'x', 'check', 'retry', 'left', 'right', 'flag', 'undo', 'sun', 'moon', 'gear', 'keyboard', 'grid', 'external']

/** A sample site link when no subject has one (same shape as links.json). */
const SAMPLE_LINK: LinkItem = {
  id: 'sample-site',
  title: 'Course summary site',
  subtitle: '2110000 · Sample course',
  note: 'Any external site, with its own colour',
  url: 'https://example.com/',
  kind: 'site',
  color: '#8ab8ff',
}

/** The Home card of a real subject (the first one with due cards or a plan), live with its progress. */
function SubjectCardDemo() {
  const subj = SUBJECTS.find((x) => !x.archived && sectionsOf(x).some((m) => m.id === 'flashcards')) ?? SUBJECTS[0]
  const progress = useSubjectsProgress(subj ? [subj] : [])
  if (!subj) return null
  return (
    <Demo
      title="Subject card"
      where="app/pages/Home.tsx"
      note="Home: kind, name, countdown or goal, today's cards and plan, progress line. Hover: lift, a stroke in the subject's colour, longer tab."
      code={`<SubjectCard subject={subject} progress={progress.get(subject.id)!} />`}
    >
      <div className={s.cardDemo}>
        <SubjectCard subject={subj} progress={progress.get(subj.id)!} />
      </div>
    </Demo>
  )
}

/** A preview link card: a real site link if a subject has one (Y3T1 Final), else a sample. */
function LinkCardDemo() {
  const t = today()
  const site = SUBJECTS.flatMap((x) => indexOf(x.id).links).find((l) => l.kind === 'site' && l.image)
  return (
    <Demo
      title="Link card"
      where="modules/links/LinkCard.tsx"
      note="Links page: screenshot (npm run shots:links), the link's own colour, title, code, note, date (date only) with Done / in N days, Opened. Hover: lift, colour stroke, longer tab, Open site."
      code={`<LinkCard link={link} now={today()} opened={opened.has(link.id)} onOpen={() => markLinkOpened(subject.id, link.id)} />`}
    >
      <div className={s.cardDemo}>
        <LinkCard link={site ?? SAMPLE_LINK} now={t} opened />
      </div>
    </Demo>
  )
}

function UiParts() {
  const [sheet, setSheet] = useState(false)
  const base = SUBJECTS[0]
  const t = today()
  const samples: [string, SubjectConfig][] = base
    ? [
        ['Exam ahead', { ...base, type: 'course', examDate: addDays(t, 42), examLabel: 'Final', targetDate: undefined }],
        ['No date', { ...base, type: 'skill', examDate: undefined, targetDate: undefined, goal: { label: 'Target 600+' } }],
        ['Passed', { ...base, type: 'course', examDate: addDays(t, -3), examLabel: 'Final', targetDate: undefined }],
      ]
    : []
  return (
    <div className={s.grid}>
      <Demo
        title="Buttons"
        where="components/ui/Button.tsx"
        code={`<Button>Primary</Button>
<Button variant="ghost">Ghost</Button>
<Button variant="quiet">Quiet</Button>
<Button size="sm">Small</Button>
<ButtonLink to="/toeic/flashcards/review">Review</ButtonLink>`}
      >
        <div className={s.row}>
          <Button>Primary</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="quiet">Quiet</Button>
          <Button size="sm">Small</Button>
          <Button disabled>Disabled</Button>
        </div>
      </Demo>

      <Demo title="Icons" where="components/ui/Icon.tsx" code={`<Icon name="cards" size={20} />`}>
        <div className={s.icons}>
          {ICONS.map((n) => (
            <span key={n} title={n}>
              <Icon name={n} />
              <small>{n}</small>
            </span>
          ))}
        </div>
      </Demo>

      <SubjectCardDemo />
      <LinkCardDemo />

      <Demo title="Countdown" where="components/ui/SubjectBits.tsx" note="Days to the exam or target date, the goal when there is no date." code={`<Countdown subject={subject} label="days to go" />`}>
        <div className={s.row} style={{ justifyContent: 'space-between' }}>
          {samples.map(([label, subj]) => (
            <div key={label} className={s.sample}>
              <small className="muted">{label}</small>
              <Countdown subject={subj} align="left" />
            </div>
          ))}
        </div>
      </Demo>

      <Demo
        title="Subject card parts"
        where="components/ui/SubjectBits.tsx"
        note="The index tab and name take the subject's colours from data-subject."
        code={`<article data-subject={subject.id}>
  <IndexTab />
  <SubjectName as="h2">{subject.title}</SubjectName>
</article>`}
      >
        {base && (
          <div data-subject={base.id} className={s.subjectCard}>
            <IndexTab />
            <SubjectName as="h2" className={s.subjectName}>
              {base.title}
            </SubjectName>
          </div>
        )}
      </Demo>

      <Demo title="Progress meter" where="components/ui/SubjectBits.tsx" code={`<ProgressMeter label="Stage 1" value={3} max={5} right="3 / 5" />`}>
        <ProgressMeter label="Stage 1" value={3} max={5} right="3 / 5" />
        <ProgressMeter label="Office words" value={18} max={30} right="60 %" />
      </Demo>

      <Demo title="Empty state" where="components/ui/SubjectBits.tsx" note="One sentence and one action, for every empty list." code={`<EmptyState action={<Button>Build plan</Button>}>No plan yet.</EmptyState>`}>
        <EmptyState action={<Button size="sm">Build plan</Button>}>No plan yet.</EmptyState>
      </Demo>

      <Demo title="Highlighter mark" where="components/ui/SubjectBits.tsx" code={`<Mark>the key idea</Mark>`}>
        <p style={{ margin: 0 }}>
          Remember <Mark>the key idea</Mark> first.
        </p>
      </Demo>

      <Demo title="Sheet" where="components/ui/Sheet.tsx" note="Bottom sheet on phones, a dialog on wider screens. Esc or the scrim closes it." code={`<Sheet open={open} onClose={() => setOpen(false)} title="Import progress">…</Sheet>`}>
        <Button variant="ghost" onClick={() => setSheet(true)}>
          Open sheet
        </Button>
        <Sheet open={sheet} onClose={() => setSheet(false)} title="Example sheet">
          <p style={{ marginTop: 0 }}>Content of the sheet.</p>
          <Button onClick={() => setSheet(false)}>Done</Button>
        </Sheet>
      </Demo>

      <Demo
        title="Floating panel"
        where="components/panel/FloatingPanel.tsx"
        note='The "Tables" button at the bottom right of this page. A chapter gets one from its subject; the last tab used is remembered.'
        code={`<FloatingPanel title="Reference" buttonLabel="Tables" tabs={[EXAMPLE_TAB]} />`}
      >
        <span className="muted small">See the button at the bottom right.</span>
      </Demo>
    </div>
  )
}

function StudyTools() {
  const [status, setStatus] = useState<Status>('new')
  const [pick, setPick] = useState<number[]>([])
  const [revealed, setRevealed] = useState(false)
  const base = SUBJECTS[0]
  return (
    <div className={s.grid}>
      <Demo title="Question card" where="modules/quiz/QuestionCard.tsx" note="Pick an answer: instant feedback and the explanation. Used by quiz sets, retry and chapter embeds.">
        <QuestionCard
          subjectId="collection"
          q={SAMPLE_QUESTION}
          label="1"
          status={status}
          pick={pick}
          lang="en"
          onPick={(i) => {
            setPick([i])
            setStatus(SAMPLE_QUESTION.answer.includes(i) ? 'right' : 'wrong')
          }}
          onShowAnswer={() => {
            setPick([])
            setStatus('revealed')
          }}
          onTryAgain={() => {
            setPick([])
            setStatus('new')
          }}
        />
      </Demo>

      <VideoDemo />

      <Demo title="Flashcard" where="modules/flashcards/CardFace.tsx" note="Tap the card to turn it. In a review the grade buttons sit under it.">
        <div data-subject={base?.id} className={s.cardStage}>
          <div className={`${fc.fcard} ${revealed ? fc.revealed : ''}`} role="button" tabIndex={0} onClick={() => setRevealed(!revealed)} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && setRevealed(!revealed)}>
            <span className={fc.tab} aria-hidden />
            <div className={fc.deckLabel}>Finance words</div>
            <CardFront card={SAMPLE_CARD} lang="en" />
            {revealed ? <CardBack card={SAMPLE_CARD} lang="en" /> : <div className={fc.reveal}>Tap the card to show the answer</div>}
          </div>
        </div>
      </Demo>
    </div>
  )
}

/** A linked video (the first one in any subject's links.json) and a sample answer sheet that seeks it. */
function VideoDemo() {
  const recs = useQuizRecords('collection')
  const player = useRef<VideoPlayerHandle>(null)
  const video = SUBJECTS.flatMap((x) => indexOf(x.id).links).find((l) => l.youtube)?.youtube?.id ?? 'KC-rMeoYAks'
  return (
    <>
      <Demo
        title="Video player"
        where="components/media/VideoPlayer.tsx"
        note="YouTube (youtube-nocookie) inside the site: play, −5 s, speed 0.75 / 1 / 1.25, Loop A–B, time. Keys: Space, ←, L. If the video can't play here it shows a link to YouTube. ref.seek(seconds) jumps."
        code={`<VideoPlayer ref={player} videoId={link.youtube.id} title={link.title} onFirstPlay={() => markLinkOpened(subject.id, link.id)} />`}
      >
        <VideoPlayer ref={player} videoId={video} title="Sample video" keys={false} />
      </Demo>
      <Demo
        title="Answer sheet"
        where="modules/quiz/AnswerSheet.tsx"
        note='For a practice-test video (set kind "answer-sheet"): mark A–D while it plays, Check answers saves them as normal quiz answers, then each row shows right / wrong, the reason and a replay button.'
        code={`<AnswerSheet subjectId={subject.id} set={set} recs={recs} onSeek={(sec) => player.current?.seek(sec)} />`}
      >
        <AnswerSheet subjectId="collection" lang="en" set={SAMPLE_SHEET} recs={recs} onSeek={(sec) => player.current?.seek(sec)} keys={false} />
      </Demo>
    </>
  )
}

interface Template {
  title: string
  url: string
  what: string
  from: string
  example?: string
}

/** file name of a template's preview: public/collection/<shot>.webp (made by `npm run shots`) */
const shotOf = (title: string) => title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

function templates(): Template[] {
  const live = SUBJECTS.filter((x) => !x.archived)
  const sec = (module: string) => {
    for (const subj of live) {
      const found = sectionsOf(subj).find((x) => x.id === module)
      if (found) return { subj, to: found.to }
    }
    return undefined
  }
  const summary = sec('summary')
  const quiz = sec('quiz')
  const cards = sec('flashcards')
  const firstChapter = summary && indexOf(summary.subj.id).chapters[0]
  const firstSet = quiz && indexOf(quiz.subj.id).quiz[0]
  const firstDeck = cards && indexOf(cards.subj.id).decks[0]
  const overview = sec('overview')
  // the Links page with sections (TOEIC Listening) and one of its videos with an answer sheet
  const practice = live.find((x) => indexOf(x.id).linkSections.length > 0)
  const practiceTo = practice && sectionsOf(practice).find((x) => x.id === 'links')?.to
  const sheetSets = practice ? new Set(indexOf(practice.id).quiz.filter((q) => q.kind === 'answer-sheet').map((q) => q.id)) : new Set<string>()
  const videoLink = practice && indexOf(practice.id).links.find((l) => l.youtube && l.quiz && sheetSets.has(l.quiz))
  return [
    { title: 'Home', url: '/', what: 'Due cards and today’s plan for every subject, nearest deadline first.', from: 'every subject config + progress', example: '/' },
    { title: 'Subject overview', url: '/:subject', what: 'Goal and countdown, today, progress per module, current stage, Continue.', from: 'subject config + progress', example: overview?.to },
    { title: 'Chapter list', url: '/:subject/summary', what: 'Lessons and extras with read ticks and a Continue button.', from: 'chapters/*.mdx frontmatter', example: summary?.to },
    { title: 'Chapter', url: '/:subject/summary/:chapter', what: 'Numbered sections, chapter menu, reading progress, find in page, read tick.', from: 'chapters/<id>.mdx', example: summary && firstChapter ? `${summary.to}/${firstChapter.id}` : undefined },
    { title: 'Quiz overview', url: '/:subject/quiz', what: 'Score per set, accuracy by topic, retry wrong answers.', from: 'quiz/*.json', example: quiz?.to },
    { title: 'Quiz set', url: '/:subject/quiz/:set', what: 'Focus page: questions with instant feedback, filters, keys A–D.', from: 'quiz/<id>.json', example: quiz && firstSet ? `${quiz.to}/${firstSet.id}` : undefined },
    { title: 'Flashcards', url: '/:subject/flashcards', what: 'Cards to study today, decks, next 7 days, reported cards.', from: 'decks/*.json', example: cards?.to },
    { title: 'Review session', url: '/:subject/flashcards/review', what: 'Focus page: card, Again / Hard / Good / Easy, swipe, undo.', from: 'decks + review log', example: cards ? `${cards.to}/review` : undefined },
    { title: 'Deck browser', url: '/:subject/flashcards/:deck', what: 'Search and filter a deck’s cards, see when each is due.', from: 'decks/<id>.json', example: cards && firstDeck ? `${cards.to}/${firstDeck.id}` : undefined },
    { title: 'Roadmap', url: '/:subject/roadmap', what: 'Stages and topics as a path, ticks from progress, Mark done.', from: 'roadmap.json', example: sec('roadmap')?.to },
    {
      title: 'Links page',
      url: '/:subject/links',
      what: 'With sections: folded strategy blocks, filter chips, Next up, done count, video and site cards. Without: the plain site grid.',
      from: 'links.json + quiz/*.json',
      example: practiceTo,
    },
    {
      title: 'Video page',
      url: '/:subject/links/:id',
      what: 'The video inside the site with its quiz or answer sheet beside it; replay buttons jump the video.',
      from: 'links.json (youtube, quiz) + quiz/<id>.json',
      example: practiceTo && videoLink ? `${practiceTo}/${videoLink.id}` : undefined,
    },
    { title: 'Study plan', url: '/:subject/plan', what: 'Dated tasks from the roadmap: today, slipped, next 14 days, rebuild.', from: 'roadmap.json + study time in the config', example: sec('plan')?.to },
    { title: 'Settings', url: '/settings', what: 'Theme, export / import progress, reset.', from: 'app', example: '/settings' },
    { title: 'Not found', url: 'any unknown path', what: 'Friendly 404 with a way home.', from: 'app', example: '/no-such-page' },
  ]
}

/** "light" / "dark" as the app shows it now (follows the theme toggle and "follow system"). */
function useScheme() {
  const [scheme, setScheme] = useState(currentScheme)
  useEffect(() => {
    const o = new MutationObserver(() => setScheme(currentScheme()))
    o.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    return () => o.disconnect()
  }, [])
  return scheme
}

/** The preview for the current theme; a missing dark shot falls back to the light one. */
function useShotSrc(tp: Template): [string | undefined, (src: string) => void] {
  const scheme = useScheme()
  const [failed, setFailed] = useState<string[]>([])
  const light = `/collection/${shotOf(tp.title)}.webp`
  const dark = `/collection/${shotOf(tp.title)}-dark.webp`
  const order = scheme === 'dark' ? [dark, light] : [light]
  return [order.find((x) => !failed.includes(x)), (src) => setFailed((f) => (f.includes(src) ? f : [...f, src]))]
}

function Preview({ tp, onOpen }: { tp: Template; onOpen: () => void }) {
  const [src, fail] = useShotSrc(tp)
  if (!src || !tp.example)
    return (
      <div className={s.shotMissing}>
        {tp.example ? (
          <>
            No preview yet · run <code>npm run shots</code>
          </>
        ) : (
          'No example content yet'
        )}
      </div>
    )
  return (
    <button type="button" className={s.shot} onClick={onOpen} aria-label={`Show the ${tp.title} preview bigger`}>
      <img key={src} src={src} alt={`${tp.title} page`} loading="lazy" width={1280} height={800} onError={() => fail(src)} />
    </button>
  )
}

function BigPreview({ tp }: { tp: Template }) {
  const [src, fail] = useShotSrc(tp)
  return src ? <img key={src} src={src} alt={`${tp.title} page`} onError={() => fail(src)} /> : null
}

function PageTemplates() {
  const list = templates()
  const [big, setBig] = useState<Template | null>(null)
  useEffect(() => {
    if (!big) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setBig(null)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [big])
  return (
    <>
      <p className={s.note}>
        Every page is made from content files and progress; add the file and the page appears. Click a preview to see it bigger. Previews are screenshots with no progress, in light and dark to match the app:
        run <code>npm run shots</code> (with the app running) after a page changes.
      </p>
      <ul className={s.templates}>
        {list.map((tp) => (
          <li key={tp.title} data-shot={shotOf(tp.title)} data-example={tp.example}>
            <Preview tp={tp} onOpen={() => setBig(tp)} />
            <div className={s.tplBody}>
              <div className={s.tplHead}>
                <b>{tp.title}</b>
                <code className={s.where}>{tp.url}</code>
              </div>
              <p>{tp.what}</p>
              <span className="small muted">From {tp.from}</span>
            </div>
          </li>
        ))}
      </ul>
      {big && (
        <div className={s.lightbox} role="dialog" aria-modal="true" aria-label={`${big.title} preview`} onClick={() => setBig(null)}>
          <figure onClick={(e) => e.stopPropagation()}>
            <BigPreview tp={big} />
            <figcaption>
              <b>{big.title}</b> <code className={s.where}>{big.url}</code>
              <button type="button" className={s.lbClose} onClick={() => setBig(null)} aria-label="Close">
                <Icon name="x" size={18} />
              </button>
            </figcaption>
          </figure>
        </div>
      )}
    </>
  )
}

/** Every subject's own widgets (listed in its widgets/index.ts `collection`), loaded lazily, live with their MDX. */
function SubjectWidgetsPart() {
  const [loaded, setLoaded] = useState<{ subject: SubjectConfig; w: SubjectWidgets }[] | null>(null)
  useEffect(() => {
    let alive = true
    const withWidgets = SUBJECTS.filter((x) => x.widgets)
    void Promise.all(withWidgets.map(async (subject) => ({ subject, w: await subject.widgets!().catch(() => ({}) as SubjectWidgets) }))).then((r) => {
      if (alive) setLoaded(r)
    })
    return () => {
      alive = false
    }
  }, [])
  if (!loaded) return <p className={s.note}>Loading…</p>
  const items = loaded.flatMap(({ subject, w }) =>
    (w.collection ?? []).map((c) => ({ subject, c, C: (w.mdxComponents as Record<string, ComponentType> | undefined)?.[c.name] })),
  )
  if (!items.length) return <EmptyState>No subject widgets yet.</EmptyState>
  return (
    <div className={s.grid}>
      {items.map(({ subject, c, C }) => (
        <Demo key={`${subject.id}/${c.name}`} title={`${c.title} · ${subject.shortTitle ?? subject.title}`} where={`src/subjects/${subject.id}/widgets/`} note={c.note} code={c.code}>
          {C ? <C /> : <p className={s.note}>“{c.name}” is not in mdxComponents.</p>}
        </Demo>
      ))}
    </div>
  )
}
