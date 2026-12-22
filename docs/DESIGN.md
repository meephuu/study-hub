# Study Hub – Design

Status: **approved by Phu (2026-12-20)**; being built milestone by milestone (§9, progress in `HANDOFF.md`). Look: **Highlighted Sheet** (§7.1).
Changes made while building are listed in §11 ("Changes during the build").
Read with `CLAUDE.md` (rules), `docs/VISION.md` (why and user stories), `docs/TEMPLATE-NOTES.md` (what we port). The look is chosen in §7; the clickable mockup is `docs/mockup/index.html`.

> Two "design" files: this one (`docs/DESIGN.md`) is the **architecture and product design**. A root `DESIGN.md` may appear later: that is impeccable's **visual-system record** (tokens, components), written from the built app at the end of milestone M1. `PRODUCT.md` (root) is impeccable's product brief.

---

## 1. Stack and build

**Decision: React 19 + Vite + TypeScript + MDX + KaTeX, as a client-side SPA with React Router, on Vercel.**

| | Vite SPA (chosen) | Next.js (App Router) |
|---|---|---|
| Reuse of template code | Near 1:1: canvas widgets, `useSyncExternalStore` stores, `window`/`localStorage` code all run as-is | Every widget, store and layout piece needs `'use client'`; server components add nothing for client-only progress |
| What we'd gain | – | SSR/SEO (not needed: one user, private study), server actions/API (not needed until sync, and Supabase is called from the client anyway) |
| MDX + KaTeX | `@mdx-js/rollup` + `remark-math`/`rehype-katex`, exactly the template's pipeline | `@next/mdx`, same plugins, works, but a second config to keep in step |
| Per-subject code splitting | `import.meta.glob` lazy chunks per chapter / set / deck | Route-based splitting, also fine |
| Real URLs on Vercel | one SPA rewrite | native |
| Dev speed / complexity | fast HMR, small config | more moving parts (RSC boundaries, caching rules) |

Next.js would only pay off with server rendering or server-side data, and v1 has neither; cloud sync later is a client-side Supabase call. Vite keeps the template code reusable and the mental model small.

**Libraries**

| Need | Choice | Why |
|---|---|---|
| Router | `react-router` v7 (library mode, `createBrowserRouter`, `lazy` routes), pinned `^7` (v8 exists; not adopted) | real URLs, nested layouts, route-level code splitting |
| Content schemas | `zod` | one schema for TS types, runtime checks and `npm run validate` |
| Frontmatter | `remark-frontmatter` + `remark-mdx-frontmatter` | chapter metadata exported from the MDX module |
| Markdown inside JSON (quiz, cards) | compiled at **build time** by a small Vite plugin using the same unified pipeline (remark-gfm, remark-math, rehype-katex) | same rendering as chapters, zero runtime markdown/KaTeX JS |
| Spaced repetition | `ts-fsrs` | see §5.3 |
| Dates | `date-fns` + `date-fns-tz` (Asia/Bangkok) | day boundaries, countdowns |
| Fonts | `@fontsource/google-sans` (+ the direction's label face, self-hosted) | Thai + Latin + Greek |
| Tests | `vitest` for pure logic (scheduler, plan generator, store, migrations) | the risky parts are pure functions |

**Build**

- Single-file build, `base: './'`, hash routing: **dropped** (TEMPLATE-NOTES §1).
- `katex` pinned 0.16.x; `katexWoff2Only` plugin kept.
- `npm run build` = `validate` → `typecheck` → `vite build`. Bad content fails the deploy.
- **First load stays flat as subjects grow:** the app shell, router, theme and *subject configs* (tiny objects) are in the entry chunk. Chapters, quiz sets, decks, roadmaps and subject widgets are separate lazy chunks loaded by `import.meta.glob` (non-eager). A generated **content index** (§4.6) gives Home the counts it needs without loading any deck or set.

## 2. Navigation and routes

### 2.1 Route map

| Path | Page | Notes |
|---|---|---|
| `/` | Home | all subjects at a glance (§2.3) |
| `/settings` | Settings | theme, export / import / reset progress, day-start hour |
| `/:subject` | Subject overview | target/exam, countdown, format, progress, today |
| `/:subject/summary` | Chapter list | groups: lessons, extra (cheat sheet) |
| `/:subject/summary/:chapter` | Chapter page | template reading page |
| `/:subject/quiz` | Quiz overview | sets, per-topic stats, retry wrong |
| `/:subject/quiz/:set` | One question set | |
| `/:subject/quiz/retry` | Retry session | questions whose last attempt was wrong (filterable by topic) |
| `/:subject/flashcards` | Deck list | due / new / learned per deck, "Review all" |
| `/:subject/flashcards/review` | Review session | all decks; `?deck=<id>` for one deck |
| `/:subject/flashcards/:deck` | Deck browser | card list, search, per-card state |
| `/:subject/roadmap` | Roadmap | stages → topics with completion |
| `/:subject/plan` | Study plan | today + days list, edit, reschedule |
| `/:subject/links` | Resources | external links; with `sections` the practice list (TOEIC Listening); only when the subject has `links.json` |
| `/:subject/links/:id` | Video page | a link with `youtube`: the player and its quiz beside it |
| *later* `/:subject/mock`, `/:subject/mock/:exam` | Mock exam | reserved |
| *later* `/dashboard`, `/:subject/notes` | Dashboard, notes | reserved |

- Subject ids are kebab-case and may not be a reserved word: `settings`, `dashboard`, `about`, `api`, `assets`, `login`.
- A section route exists only when the subject enables that module; otherwise it 404s to a friendly "not in this subject" page.
- Unknown chapter / set / deck ids show the 404 page with a link back to the list (the template's "[not found]" spirit).
- Each page sets `document.title` = `<page> · <subject short title> · Study Hub`.
- "Continue where I left off": the app stores the last path per subject (`app/nav` namespace); opening `/:subject/summary` with no chapter offers "Continue: 4.3 IP addressing".

### 2.2 Two-level navigation

The global level is **Home + subjects**; the subject level is **that subject's sections**. They live in one sidebar on large screens instead of two side-by-side rails.

| Width | Global (subjects) | Subject sections | Chapter TOC |
|---|---|---|---|
| **Desktop ≥ 1100 px** | Left sidebar 264 px: name, Home, subjects ranked by nearest deadline (highlighter tab mark + days left) | The current subject expands in place under its name, showing its sections; the current section is highlighted | Chapter pages: right column ≥ 1280 px; 1100–1279 px: inside the sidebar under "Summary" (like the template) |
| **Tablet 768–1099 px** | Sidebar becomes a drawer (☰ in the top bar) | Horizontal section tabs under the top bar (scrollable) | Collapsible "On this page" at the top of the chapter |
| **Phone < 768 px (designed at 390)** | Drawer from the top bar | **Bottom tab bar** with up to 4 sections + "More" (order from the subject config, so TOEIC shows Today/Cards/Quiz/Plan first) | "On this page" sheet from the top bar |

- **Collapse:** `[` (or the ‹ button) shrinks the desktop sidebar to a thin icon rail (68 px, Phu 2026-12-21): Home, each subject as a letter chip in its highlighter colour, the open subject's sections as icons, then dark mode / Collection / Settings / Shortcuts; names show as tooltips, › at the top expands it. The drawer below 1100 px is always full. State is a UI preference in the store (`app/ui`, key `sidebarCollapsed`), so it follows to other devices once sync exists.
- **Top bar (tablet/phone):** ☰, subject short title or page title, search button (chapter pages), theme toggle in the drawer.
- **Focus:** the review session and a quiz set hide the bottom bar and use the full screen; a single × returns to where you came from.

**Keyboard shortcuts** (ignored while typing in an input):

| Key | Action |
|---|---|
| `[` | collapse / expand sidebar (template) |
| `Ctrl/⌘ F`, `/` | find in page on chapter pages (template; `Ctrl F` again = browser find) |
| `g h` · `g s` | go Home · go to the current subject overview |
| `?` | shortcut help sheet |
| Review: `Space`/`Enter` | reveal |
| Review: `1 2 3 4` | Again / Hard / Good / Easy |
| Review: `Z` | undo last grade |
| Quiz: `A–D` or `1–4`, `Enter` | pick a choice, next question |

### 2.3 Home

Phu's confirmed priority: **every subject at a glance**. Home is a list of subjects, nearest deadline first (subjects without a date go last, then archived ones collapsed). Each subject row shows:

- name, type (course / skill), index tab in the subject's highlighter colour;
- **countdown** to `examDate` / `targetDate` ("73 days · Tue 3 Mar"); a skill without a date shows its goal instead ("Target 600+");
- **due cards today** with a "Review" button straight into that subject's review session;
- **today's plan items** (checkable in place; a slipped item is marked and offers "Move to today");
- one line of progress (chapters read, cards learned, quiz accuracy).

The page heading summarises the day ("63 cards due across 3 subjects"). Empty states: no subjects (first run → points to "How to add a subject"), nothing due ("All caught up · next due tomorrow, 24 cards").

## 3. Subject system

### 3.1 Folder layout

```
src/
  app/                    shell, router, layouts, Home, Settings, 404
  modules/                one folder per module (summary, quiz, flashcards, roadmap, plan, overview, links)
    <module>/index.ts     defineModule(...) – routes, menu label, today(), stats()
  components/             shared library (ported + new, §7.3)
  lib/                    store/, schedule/, plan/, content/, dates, plot, hooks
  styles/                 tokens, themes, global, prose, fonts
  subjects/
    toeic/
      subject.config.ts   the only required file
      chapters/           00-format.mdx, l1-photographs.mdx, …
      quiz/               part5-tenses-1.json, …
      decks/              vocab-office.json, …
      roadmap.json
      links.json          optional: external resources (YouTube etc.)
      assets/             images used by chapters / questions (jpg, png, webp, svg)
      widgets/            optional: index.ts exporting mdxComponents and panelTabs
      NOTES.md            optional: sources, scope, exam rules for content sessions (the old CLAUDE.md "documents" part)
  generated/              content-index.json (written by validate, git-ignored)
scripts/
  validate.ts             schema + cross-reference checks; writes the content index
  new-subject.ts          scaffolds a subject folder (optional helper)
```

### 3.2 Subject config

```ts
// src/subjects/toeic/subject.config.ts
import { defineSubject } from '@/lib/content/subject'

export default defineSubject({
  id: 'toeic',                       // = folder name = URL segment, forever
  title: 'TOEIC Listening & Reading',
  shortTitle: 'TOEIC',
  type: 'skill',                     // 'course' | 'skill'
  lang: 'th',                        // content language; chapters may override
  colors: { band: '#ffe45c', name: '#a67c00', ink: '#7a5c00', inkDark: '#ffe45c' },
  goal: { label: 'Score 600+', score: 600, scale: { min: 10, max: 990 } },
  targetDate: undefined,             // skill: optional ISO date · course: examDate (required)
  study: { minutesPerDay: 60, days: ['mon','tue','wed','thu','fri','sat'] },
  modules: [                         // menu order = array order; phone bottom bar takes the first 4
    { module: 'overview' },
    { module: 'flashcards' },
    { module: 'quiz' },
    { module: 'plan' },
    { module: 'summary', label: 'Reading' },
    { module: 'roadmap' },
    { module: 'links', label: 'Listening' },
  ],
  sources: [
    { id: 'ets-lr', title: 'TOEIC Listening and Reading Test', publisher: 'ETS', url: '…' },
  ],
  style: { prose: 'highlighter' },   // optional content style (§7.2)
  widgets: () => import('./widgets'),// optional, lazy
})
```

`defineSubject` is typed by a zod schema (`SubjectConfigSchema`): `course` requires `examDate` and `examLabel` ("Midterm", "Final"); `skill` requires `goal`. `archived: true` hides a subject from the countdown list (old courses after their exam).

### 3.3 Auto-discovery

```ts
// src/lib/content/registry.ts
const configs = import.meta.glob('/src/subjects/*/subject.config.ts', { eager: true, import: 'default' })
const chapters = import.meta.glob('/src/subjects/*/chapters/*.mdx')        // lazy, one chunk each
const quizSets  = import.meta.glob('/src/subjects/*/quiz/*.json')          // lazy, through the content plugin
const decks     = import.meta.glob('/src/subjects/*/decks/*.json')         // lazy
const roadmaps  = import.meta.glob('/src/subjects/*/roadmap.json')         // lazy
```

Adding a folder with a valid `subject.config.ts` makes the subject appear in the sidebar, Home and routes. Nothing else is registered by hand.

### 3.4 Subject widgets and floating-panel tabs

```ts
// src/subjects/network/widgets/index.ts   (when Network migrates)
export const mdxComponents = { SubnetCalc, DijkstraSim, CrcCalc }      // usable in this subject's MDX only
export const panelTabs = NET_TABS                                         // floating panel tabs
export const panel = { title: 'Reference', buttonLabel: 'Subnet / ICMP' }
```

The chapter page merges shared `mdxComponents` with the subject's when that subject's widgets chunk loads; other subjects never download them. Same for the floating panel (`FloatingPanel` reads `panelTabs`; no panel when absent). A widget used in MDX but not exported fails `validate` (it scans MDX for capitalised JSX tags).

### 3.5 Module contract

```ts
defineModule({
  id: 'flashcards',
  label: 'Flashcards',
  routes: (subject) => RouteObject[],            // lazy route modules
  today?: (ctx) => TodayItem[],                  // used by Home and Overview (due count, plan items)
  stats?: (ctx) => ModuleStats,                  // used by Overview, Roadmap completion, later Dashboard
  namespace: 'flashcards',                       // store namespace suffix (§6)
})
```

`ctx` = `{ subject, index (content index slice), store, today }`. Modules never import another module's internals; they talk through `stats()` (e.g. Roadmap asks Quiz for a set's best score).

## 4. Content schemas

All content is checked by zod schemas in `src/lib/content/schemas.ts`. JSON files are **one object per file, 2-space indent, stable key order, one question/card per block**, so a git diff shows exactly which item changed. Prose fields are **Markdown strings** (GFM + `$math$`), never raw HTML.

### 4.1 Chapter frontmatter (MDX)

```yaml
---
id: l2-question-response      # forever; also the URL segment
no: 2                         # badge: number for lessons, letter for extras ('C')
group: lesson                 # lesson | extra
title: "Part 2: Question–Response"
subtitle: Part 2              # short menu name
blurb: Wh-questions, yes/no, statements, and the distractor patterns
lang: th                      # optional override
accent: "#2e9e4f"             # optional per-chapter accent; or { band: "#a8edc0", ink: "#2a6a46" } = pastel highlighter (also the dark-mode ink) + dark ink for white
sources: [{ ref: ets-lr, at: "Part 2 description" }]   # refs into subject sources
minutes: 25                   # estimated reading time (plan generator)
status: ready                 # draft | ready (draft shows as "coming soon")
---
```

### 4.2 Quiz set (`quiz/<set-id>.json`)

Extends the template's `questions.json` (one set per file instead of one big array):

```json
{
  "id": "part5-tenses-1",
  "title": "Part 5 · Verb tenses 1",
  "topic": "grammar/tenses",
  "toeicPart": 5,
  "sources": [{ "ref": "ets-lr" }],
  "passages": [],
  "questions": [
    {
      "id": "q01",
      "prompt": "The quarterly report ___ to all managers by Friday.",
      "choices": ["will send", "will be sent", "sending", "has sent"],
      "answer": [1],
      "explanation": "Passive future: the report *is sent* (by someone). **will be sent** … why each other choice is wrong …",
      "tags": ["passive", "future"],
      "difficulty": 2
    }
  ]
}
```

| Field | Rule |
|---|---|
| `id` (set, question) | forever; question key = `<set id>/<question id>` |
| `prompt`, `choices[]`, `explanation` | Markdown; `explanation` **required** |
| `answer` | indexes, ≥ 1; several = several accepted (template) |
| `passage` | optional id into `passages[]` (Part 6/7 texts shared by several questions) |
| `images` | optional `[{ src, alt, after: 'prompt' }]`, files in `assets/` (replaces the template's `parts[]`/`img[]` split) |
| `tags`, `topic` | topic stats and "retry wrong" filters |
| `difficulty` | 1–3 |
| `toeicPart` | 1–7, set or question level (skill subjects may use any `section` string instead) |
| `media` | reserved: `{ audio?: string, youtube?: string, start?: number }` – the schema accepts it now so Listening audio can come later without a migration |

### 4.3 Flashcard deck (`decks/<deck-id>.json`)

```json
{
  "id": "vocab-office",
  "title": "Office & meetings",
  "lang": "en",
  "newPerDay": 15,
  "tags": ["vocab", "business"],
  "cards": [
    {
      "id": "agenda",
      "front": "agenda",
      "back": "a list of items to be discussed at a meeting",
      "meaningTh": "วาระการประชุม",
      "pos": "noun",
      "ipa": "/əˈdʒen.də/",
      "example": "The first item on the **agenda** is the budget.",
      "exampleTh": "วาระแรกคือเรื่องงบประมาณ",
      "tags": ["meetings"]
    }
  ]
}
```

Card key = `<deck id>/<card id>`. `front` and `back` are required; `meaningTh`, `pos` (`noun | verb | adjective | adverb | preposition | conjunction | phrase | phrasal-verb | collocation`), `ipa`, `example`, `exampleTh`, `notes`, `tags`, `source` optional. Validation rejects duplicate card ids in a deck and duplicate `front` text within a subject (warns).

### 4.4 Roadmap (`roadmap.json`)

```json
{
  "stages": [
    {
      "id": "s2-grammar-core",
      "title": "Grammar core for Part 5",
      "goal": "≥ 80 % on Part 5 sets 1–3",
      "topics": [
        {
          "id": "tenses",
          "title": "Verb tenses and voice",
          "hours": 3,
          "links": [
            { "chapter": "g1-tenses" },
            { "quiz": "part5-tenses-1", "minScore": 0.8 },
            { "deck": "grammar-patterns", "learned": 0.9 },
            { "link": "yt-part5-tenses" }
          ]
        }
      ]
    }
  ]
}
```

Every reference must exist (`validate` checks chapter / quiz / deck / link ids). `hours` per topic drives the plan.

### 4.5 Links (`links.json`, optional)

```json
{ "links": [ { "id": "yt-part2-1", "title": "…", "url": "https://www.youtube.com/watch?v=…", "kind": "youtube",
  "section": "Part 2", "minutes": 14, "checkedAt": "2026-12-21", "channel": "…" } ] }
```

`checkedAt` is required: the content rule says every external link is opened and checked before it is added.

### 4.6 `npm run validate`

`scripts/validate.ts` (run with `tsx`):

1. Parse every `subject.config.ts`, chapter frontmatter, quiz set, deck, roadmap and links file with its zod schema.
2. Cross-checks: ids unique and kebab-case; roadmap refs exist; chapter `sources[].ref` exist in the subject's sources; images exist in `assets/`; MDX JSX tags are registered (shared or subject widgets); `answer` indexes are inside `choices`; skill subjects have at least one source.
3. **ID stability check:** compares ids against the last commit (`git show HEAD:…`) and fails when an id disappeared or was renamed, unless it is listed in the subject's `retired.json`. This protects progress keys.
4. Writes `src/generated/content-index.json`: per subject the chapter list (id, title, minutes, status), set ids with question counts and tags, deck ids with card ids, roadmap topics with hours. Home, Overview, Roadmap and Plan read this, not the full content.

Errors print as `toeic/quiz/part5-tenses-1.json › questions[3].answer: index 4 is outside choices (4)`. Exit code 1 fails `npm run build` and the Vercel deploy.

## 5. Feature modules

### 5.1 Summary (ported)

- **Reads:** chapter MDX (lazy), frontmatter, subject sources, subject widgets / panel tabs.
- **Saves** (`<subject>/summary`): `pos:<chapter>` (block index + offset, template algorithm), `read:<chapter>` (`{ at, how: 'scrolled' | 'marked' }`), `last` (last chapter).
- **Screens:** chapter list (lessons + extras, "coming soon" for `draft`), chapter page = template layout: big-number header + source line + callout legend, numbered `##` sections, TOC with scroll spy, reading progress bar, reading-position toast, find in page, `Callout`/`Solution`/`Compare`/`Figure`/widgets, floating panel, chapter question set at the end, "Mark as read" + next chapter at the bottom.
- **Read rule:** a chapter counts as read when the last section scrolled into view for 3 s, or Phu presses "Mark as read" (undoable).
- **Edge cases:** chapter removed → saved position ignored; position past the end → scroll to top with no toast; narrow phone → tables and display math scroll horizontally (Dis-Sys fix); find-in-page keeps the term across chapters (template).

### 5.2 Quiz (ported + new)

- **Reads:** set JSON (lazy), content index for counts/tags.
- **Saves** (`<subject>/quiz`): `a:<set>/<q>` = `{ attempts: [{ pick: number[], correct: boolean, at }] }` (template kept only the last pick), UI filter state is not saved.
- **Screens:** overview (total score, per-set bars, **per-topic accuracy table** sorted weakest first, filters all / unanswered / wrong, "Retry wrong answers"), set page (template cards: instant feedback, explanation box, reveal set, retry question, image zoom), retry session (one question at a time, only last-attempt-wrong questions, optional topic filter; correct answers leave the pool).
- **Topic stats:** accuracy = correct last attempts / answered, per `topic` and per tag; also first-try accuracy (more honest).
- **Edge cases:** question edited after being answered (answer index changed) → attempts carry a content hash; a mismatch marks the old attempt "outdated" and the question as unanswered; multiple accepted answers (template); set with a passage → passage pinned beside the questions on desktop, collapsible above them on phone.

### 5.3 Flashcards (new)

**Algorithm: FSRS (via `ts-fsrs`), default parameters, desired retention 0.90.**

| | FSRS (chosen) | SM-2 | Leitner |
|---|---|---|---|
| Quality | best retention per review; modern Anki default | decent; "ease hell" when cards are failed often | coarse boxes, many wasted reviews |
| Our code | a maintained TS library, ~100 lines of glue | ~40 lines to write and own | ~20 lines |
| UI | Again / Hard / Good / Easy with next-interval preview | same 4 buttons (or 0–5) | right / wrong |
| Later value | the review log can tune parameters to Phu once there are ~1000 reviews | none | none |

FSRS is the simplest choice that is not a compromise: we don't implement the maths, the four buttons are the same as SM-2, and it schedules fewer reviews for the same memory, which matters for a 900-card TOEIC vocabulary.

- **Reads:** deck JSON (lazy), content index (card ids for "new" counts).
- **Saves** (`<subject>/flashcards`): `log` = append-only review log `{ card, rating, at, elapsedMs }` (**source of truth**); `c:<deck>/<card>` = FSRS card state (a cache rebuilt from the log when needed); `day:<YYYY-MM-DD>` = `{ newSeen, reviewed }` counters; `flags` = cards Phu reported as wrong (exported for a content session).
- **Daily limits:** new cards per day: deck `newPerDay` else subject default 20, also capped by a subject total; reviews per day: 200 (setting). The **day starts at 04:00 Asia/Bangkok**, so a 1 a.m. session still counts for the previous day.
- **Queue order:** learning/relearning cards whose step is due → due reviews (most overdue first, then random) → new cards interleaved 1 per 4 reviews. Sibling cards from the same note are not shown the same day (reserved: v1 has one card per item).
- **Review session flow:** header (deck or "All decks", remaining: new / learning / review counts, ×) → front (word, part of speech) → reveal (tap, Space) → back (meaning, Thai meaning, IPA, example + Thai) → grade buttons each showing its next interval ("<10m", "2d", "5d", "12d") → next card. Undo (Z / ↶) restores the previous card and state. End screen: cards done, again-rate, time spent, next due ("Tomorrow: 24"), buttons back to subject / Home. "Study more" offers extra new cards beyond the limit (explicit).
- **Phone gestures:** tap card = reveal; after reveal, swipe right = Good, swipe left = Again; Hard and Easy stay as buttons (swipes for only the two most common grades avoids accidental Easy). Buttons are in the bottom thumb zone, ≥ 48 px tall.
- **Deck list:** per deck new / learning / due today / learned (stability ≥ 21 days) and "Review all"; deck browser lists cards with state and next due date, searchable.
- **Edge cases:** card removed from content → its state is ignored (log kept); card text edited → state kept (stable id); clock change / travel → day key always computed in Asia/Bangkok; nothing due → empty state with next due time; >200 due after a break → "Catch up" banner suggesting a split over several days.

### 5.4 Roadmap (new)

- **Reads:** `roadmap.json`, content index, other modules' `stats()`.
- **Saves** (`<subject>/roadmap`): `manual:<topic>` = manual done / not-done override.
- **Completion** of a topic = every link's criterion met, unless overridden: chapter → read; quiz → best score ≥ `minScore` (default 0.8); deck → share of cards with stability ≥ 21 days ≥ `learned` (default 0.9); link → opened (click recorded). Stage progress = done topic hours / total hours. The **current stage** is the first not-done stage.
- **Screens:** the stages drawn as one continuous path from "now" to the target (shape follows the chosen direction, §7), stage cards with topics, each topic's links with a tick per criterion, estimated hours left, and the target/exam at the end with its countdown.
- **Edge cases:** roadmap edited (topic added/removed) → completion recomputed, manual overrides for removed topics ignored; a subject without `roadmap.json` hides the module and the plan falls back to chapters + decks in file order.

### 5.5 Study plan (new)

- **Reads:** roadmap (topics with hours, links), content index, subject `study` settings, deadline (`examDate` / `targetDate`, optional), flashcard due forecast.
- **Saves** (`<subject>/plan`): `plan` = `{ generatedAt, settings: { minutesPerDay, days }, days: { 'YYYY-MM-DD': Task[] } }`, `t:<taskId>` = `{ done, doneAt }`. Tasks: `{ id, kind: 'chapter'|'quiz'|'deck-new'|'link'|'review'|'custom', ref?, title, minutes }`.
- **Generator** (pure function, unit tested):
  1. Remaining work = not-done roadmap topics in order, each split into tasks from its links (read chapter = chapter minutes; quiz set = 1 min/question; new cards = 1.2 min/card in chunks of the deck's `newPerDay`; link = its `minutes`).
  2. Study days = the subject's weekdays from tomorrow (or today if nothing done yet) to the deadline minus a **buffer** (last 10 % of days kept for review/mocks).
  3. Each day's capacity = `minutesPerDay` − forecast review minutes (due cards × 8 s).
  4. Fill days in order without splitting a task unless it is longer than a whole day.
  5. If the work doesn't fit, show it plainly: "Needs ~74 min/day to finish by 14 Mar (you set 60)" with options: raise minutes, add a day, or accept that the last stages won't fit. **No date set:** the plan runs at the set pace and shows the projected finish date instead.
- **Screens:** Today (checklist with links that open the task; tasks linked to a quiz or a deck tick themselves when completed), the next 14 days as a day list, week strip, settings (minutes/day, weekdays), "Rebuild plan".
- **Missed days:** unfinished tasks from past days are **not silently moved**: they are listed as "Slipped (3)" at the top of Today with "Move all to today", "Spread over next days" (reruns the generator from today) or "Skip". The revision-red marker stays until handled.
- **Editing:** drag (desktop) or "Move to…" menu (phone) to another day, change minutes, delete, add a custom task. Edits are kept; "Rebuild plan" asks whether to keep edited days.
- **Edge cases:** deadline passed → plan shows "Exam day passed" and archive suggestion; roadmap changes → banner "Roadmap changed · rebuild plan?"; zero study days left → only the buffer/review message.

### 5.6 Overview and Links

- **Overview:** goal/target or exam, countdown, the test format block for skills (TOEIC parts table with sources), progress line per module (`stats()`), today's items, "Continue" button.
- **Links:** grouped external resources (`links.json`), opened in a new tab; "opened" recorded for roadmap completion. Built 2026-12-21 (`src/modules/links/LinksPage.tsx`) as **preview cards**: picture (`image`, taken by `npm run shots:links`), the link's own tab colour (`color`), title + `subtitle` (course code) + `note`, and an optional date (`date` + `dateLabel`, date only) with "Done / Today / in N days"; header tallies how many dated links are done. Link `kind` `site` = a whole site (e.g. an old summary site). A subject whose only sections are links shows its `site` links as chips on its Home card. A subject with one section has no section tabs or bottom bar.

### 5.7 Extension points (later)

- **Mock exam:** module id `mock`, routes reserved (§2.1). Quiz schema already has `toeicPart`/`section`, `passage`, `media`, `difficulty`; a mock is `mock/<exam-id>.json` = ordered sections `{ title, minutes, sets: [setId] | questions: [ref] }`. Results in `<subject>/mock` (`attempt:<id>` with answers and timings). No score conversion unless a sourced table is added to content.
- **Dashboard:** `/dashboard` built only from modules' `stats()` and the review/answer logs (both already timestamped), so no module changes are needed.
- **Notes/highlights:** namespace `<subject>/notes`, keyed by chapter id + block index (same anchor as reading position).
- **Sync:** §6.3.

## 6. Storage layer (sync-ready)

### 6.1 Interface

```ts
type Namespace = `${string}/${string}`            // 'toeic/flashcards', 'app/ui', 'app/settings'

interface ProgressStore {
  get<T>(ns: Namespace, key: string): T | undefined
  set<T>(ns: Namespace, key: string, value: T): void
  delete(ns: Namespace, key: string): void
  list<T>(ns: Namespace, prefix?: string): Array<[key: string, value: T]>
  append<T>(ns: Namespace, log: string, entry: T): void      // append-only logs (reviews, answers)
  subscribe(ns: Namespace, listener: () => void): () => void
  batch(fn: () => void): void                                 // one notify + one write
  export(): ProgressFile
  import(file: ProgressFile, mode: 'replace' | 'merge'): ImportReport
}

// React side
useProgress<T>(ns, key): [T | undefined, (v: T) => void]   // useSyncExternalStore under the hood
useProgressList<T>(ns, prefix)
```

Feature code imports only `ProgressStore` / the hooks. An ESLint rule (`no-restricted-globals: localStorage`) outside `src/lib/store/adapters/` enforces it.

Every record is stored as `{ v: value, u: updatedAt (ISO ms), d?: deleted }`, so a backend can do per-record last-write-wins later without changing callers.

### 6.2 localStorage adapter and versions

- One localStorage key per namespace: `studyhub:v1:<ns>` holding `{ schema: n, records: { [key]: { v, u, d? } } }`, plus `studyhub:v1:<ns>:log:<name>` for logs. Writes are debounced (100 ms) and batched.
- **Migrations:** each module declares `schema` and `migrations: { [from: number]: (records) => records }`; the store runs them on first read of a namespace and keeps a backup copy (`…:backup:<n>`) of the previous version for one release.
- **Size:** the review log is the only thing that grows (~40 bytes/review; a year of daily reviews ≈ 1 MB). Settings shows storage used; above 3 MB it offers "compact log" (keeps the last 18 months). An IndexedDB adapter is the fallback if this is ever hit; same interface.
- Device id (`app/device`) is generated once and stamped on log entries.

### 6.3 Cloud save (passcode, built 2026-12-22)

One private file behind a passcode, no accounts (Phu's choice over a login, 2026-12-21). Kept in one **Supabase** table since 2026-12-22. It started on Vercel Blob, whose free plan allows 2,000 writes a month: they were used up within 12 hours of going live and Vercel locked the store for 30 days. Likely cause (other projects' bug reports + a simulation; not confirmed in Vercel's logs): Blob's `get()` returns a weak ETag (`W/…`) once a file is big enough to be compressed, `ifMatch` then refuses every write, and the app retried "busy" every 5 s without end.

- **Server:** `api/progress.ts` (Vercel function; logic in `api/_lib/progressHandler.ts`). `GET` returns the saved progress file; `PUT` takes this device's export, **merges it into the saved file on the server** (`src/lib/sync/mergeFiles.ts`: per-record LWW by `u` + log union by id, the same rule as Import → Merge) and returns the merged file. Storage is `api/_lib/supabaseStorage.ts`: the REST API of one table, `cloud_save` (`supabase/cloud-save.sql`), one row per file, called with plain `fetch` and the secret key in the `apikey` header. The write is compare-and-swap on the row's `version` number, retried up to 4 times, so two devices saving at once never lose each other's changes. Row `study-hub/progress.json` (preview deploys use `progress-preview.json`). RLS is on with no policies and the public roles have no grants, so only the server's secret key can reach the table. The function runs in Singapore (`regions` in `vercel.json`), next to the database.
- **Protection:** header `x-sync-passcode` compared in constant time (SHA-256 + `timingSafeEqual`) with env var `SYNC_PASSCODE`; HTTPS only; two limits on wrong passcodes: 5 from one address → 15 min block (in memory, per instance, cheap), and a **shared lockout** in its own row `study-hub/lock.json` (compare-and-swap, counts every address and instance): 10 wrong within an hour → cloud save locked for an hour for everyone, even with the right passcode. That makes Phu's **6-digit passcode** (chosen 2026-12-22) safe: at most 10 guesses an hour ≈ 11 years to try 10^6 codes; the cost is that someone spamming guesses can pause syncing (never progress on the devices). The passcode field opens the number keypad; body limit 4 MB; `cache-control: no-store`. 503 `not-configured` when `SYNC_PASSCODE`, `SUPABASE_URL` or `SUPABASE_SECRET_KEY` is missing. The site itself stays public (content is on GitHub anyway).
- **Client:** `src/lib/sync/cloudSave.ts` (pure, deps injected; tests run two "devices" against the real handler) + `src/app/cloudSave.ts` (the app instance). Save = PUT export → import the merged answer (merge). Load = GET → import (merge). Automatic (default on, per device): save on app open, 5 s after the last change (`store.onAnyChange`), when the tab is hidden with a change waiting, when it comes back after > 1 min, and when back online. Its own imports don't trigger a save, nor do changes made in another tab (that tab saves them). **Quiet changes** (scroll position, last page, last chapter: `quiet` in `src/app/cloudSave.ts`) never start a save: they go up with the next one, or when the tab is hidden. "Busy" is retried at most 4 times, waiting twice as long each time (10, 20, 40, 80 s), then only after the next change. Wrong passcode / rate limit stop automatic saves until the passcode is entered again.
- **Device-local:** passcode, last-sync time and the auto switch live in `app/device`, which export/import/cloud never include. "Last backup" (`app/settings`) keeps this device's value after a cloud import.
- **Settings → Cloud save:** passcode field (Turn on / Try again, Show), status (Up to date / Changes waiting to save / Saving… / Not saved), last synced, Save now / Load now, auto checkbox, Turn off on this device, clear messages for wrong passcode, too many tries, offline, not set up, too big, busy.
- **Local dev:** Vite doesn't run Vercel functions; `scripts/vite/devCloudSave.ts` answers `/api/progress` in `npm run dev` with the same handler and an in-memory store (lost on restart). Passcode `dev-passcode`, or `SYNC_PASSCODE` from the environment; `SYNC_PASSCODE=off` shows the "not set up" state.
- **Setup (Phu, once):** Supabase → New project (Free, Singapore, Data API on) → SQL Editor → run `supabase/cloud-save.sql`. Vercel → project → Settings → Environment Variables (Production): `SUPABASE_URL`, `SUPABASE_SECRET_KEY` (`sb_secret_…`, never the publishable key), `SYNC_PASSCODE` (6 digits) → redeploy.
- **Free plan:** no limit on API requests, 500 MB database. A project with no activity for a week is paused: cloud save then shows a server error until it is restored in the Supabase dashboard; progress on the devices is not affected.

### 6.3b Later option: Supabase login + per-record sync (designed, not built)

If the one-file cloud save ever gets too big or too slow (many MB of review log), or real login is wanted, this replaces it. The merge rule stays the same.

Tables (RLS: `user_id = auth.uid()`):

```sql
create table progress_records (
  user_id uuid references auth.users not null,
  ns text not null, key text not null,
  value jsonb, deleted boolean default false,
  updated_at timestamptz not null, device_id text not null,
  primary key (user_id, ns, key)
);
create table progress_logs (
  user_id uuid references auth.users not null,
  id uuid primary key,              -- generated on the device
  ns text not null, log text not null,
  entry jsonb not null, at timestamptz not null, device_id text not null
);
```

- **Offline-first:** the local store stays the source the UI reads; a sync engine keeps an outbox of changed records and new log entries, pushes when online, pulls changes since its cursor (`updated_at > last_pulled`).
- **Conflicts:** records use **last-write-wins per record by `updated_at`** (upsert through an RPC that only overwrites when the incoming `updated_at` is newer). Logs never conflict: they are merged by id. **Flashcard states are rebuilt from the merged review log**, so reviewing on the phone and the laptop offline never loses a review.
- **Login:** Supabase magic-link email for one user; until logged in, the app works exactly as v1 (local only). First login offers "upload this device's progress" and merges.
- **Env vars reserved** (Vercel, all optional in v1): `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_SYNC_ENABLED` (feature flag, default off), `VITE_APP_ENV` (`production` / `preview` / `development`; preview deploys use their own storage prefix `studyhub-preview:` so they never touch real progress).

### 6.4 Export / import

- Settings → **Export progress** downloads `study-hub-progress-YYYY-MM-DD.json` = `{ app: 'study-hub', format: 1, exportedAt, deviceId, namespaces: { [ns]: { schema, records, logs } } }`.
- **Import** validates the file, shows what it contains (subjects, counts, date), then **Merge** (per-record LWW + log union, the same rule as cloud save) or **Replace**. A backup export of the current state is downloaded automatically before Replace.
- Reminder: a small "Last backup: 12 days ago" line in Settings (no nagging popups).

## 7. Visual design

### 7.1 Direction

**Highlighted Sheet** (Phu's pick on the impeccable decision page, 2026-12-20, over "Drafting Sheet", "Line Map" and the template look), with Phu's steer: *less highlighter, each subject its own card*.

- The hub is a clean printed sheet: off-white desk (`#f6f6f3`), white **sheet-cards** with a soft shadow, black type, black pill buttons.
- **Each subject = its own sheet-card** with a small **index tab** in the subject's highlighter colour on its top edge (Home cards, the review card, the sidebar marks).
- **Subject names are set in the subject's colour** (bold, no highlight) on Home cards and the subject overview heading.
- **Highlighter ink is spent only where it marks something:** bold terms in chapter prose (the Dis-Sys habit), and nothing else. The band sits through the lower half of the letters (about 50–80 % of the line box, raised at Phu's request), not under the baseline. Numbers stay black; no tinted tiles, rings or stat walls.
- Each subject has a **colour set**: a light band colour for tabs and highlights (TOEIC yellow `#ffe45c`, Network blue `#8fd3ff`, Dis-Sys pink `#ff8fc8`), a **name colour** of the same hue dark enough for bold large text on white (≥ 3:1: TOEIC `#a67c00`, Network `#1a86c9`, Dis-Sys `#d03587`; in dark mode the band colour itself), and a text-safe ink (≥ 4.5:1) for chapter numbers, the reading bar and active markers.
- Dark mode: black ground, `#101010` sheets, bands at ~40 % strength, inks lightened.
- Countdown and goal are paragraph-size text (the number bold, tabular), not a big numeral (Phu 2026-12-21: it felt too dominant).
- The direction contract is in `.impeccable/surfaces/docs-mockup-index-html.md`; the decision sketches are in `.impeccable/mocks/decision/`.

Fixed (brief + PRODUCT.md):
- **Google Sans** for all UI and body text (Thai, Latin, Greek), self-hosted. Phu's confirmed font; no second display face in the hub (a subject's content style may add one for its chapters).
- Theme presets kept: accent presets, `warm | cool | neutral` base, `auto | light | dark` mode. **Light (white) is the default**; dark mode uses a **black** background.
- **Each subject has its own highlighter pair** (`colors` in `subject.config.ts`), chapters can override it (`applyChapterAccent`, incl. the Dis-Sys `<Def>` follows accent fix).
- No icon next to the name "Study Hub"; the favicon carries the icon: a graduation cap, white by default (`public/favicon.svg`) and in the subject's highlighter colour (`colors.band`) on that subject's pages (`src/lib/favicon.ts`, Phu 2026-12-21).
- No gamification: no streaks, badges, points or confetti.

### 7.2 Design tokens

Colours stay CSS custom properties in hex (canvas widgets mix them with `withAlpha`), generated by the template's `themes.ts`, extended:

| Token | Use |
|---|---|
| `--desk --sheet --sheet-2 --text --muted --line` | base (from `warm/cool/neutral`, light/dark): desk = page ground, sheet = cards |
| `--shadow` | the one sheet shadow |
| `--accent --accent-soft` | app accent (focus ring, selection) – near-black in this direction |
| `--hl --name --ink` | current subject's band colour, its name colour (bold large text, ≥ 3:1) and its text-safe ink (≥ 4.5:1 on `--sheet`); set from `subject.config.ts`, overridable per chapter |
| `--def --ex --warn --tip` (+ `-soft`) | callout boxes (template) |
| `--ok --bad --slip` | correct / wrong answer, slipped plan item (one reserved red) |
| `--font-sans`, `--font-mono` | Google Sans for everything (Phu's font) · code |
| `--step--1 … --step-4` | type scale (12 / 14 / 16 / 20 / 26 / 34 px), labels use only three sizes |
| `--space-1 … --space-8` | 4 px base: 4 8 12 16 24 32 48 64 |
| `--radius-s --radius-m` | 6 px / 10 px |
| `--sidebar-w --content-w --toc-w` | 264 / 760 / 220 px |
| `--tap` | 48 px minimum touch target |

Per-subject **content style** (`style` in the config) can choose: `prose: 'plain' | 'highlighter'` (Dis-Sys band), `display: <font id>` (e.g. Instrument Serif for a migrated Network), and theme `overrides` – all through tokens, never forked components.

### 7.3 Component list

**Ported** (from the template, adapted per TEMPLATE-NOTES): `Callout` (`Def`, `Example`, `Warn`, `Tip`) + `CalloutLegend`, `Solution`, `Compare`/`CompareItem`, `Figure`, `Widget` (`Controls`, `ButtonRow`, `Readout`, `PlotCanvas`), `Slider`, `FloatingPanel` + `PanelParts`, `QuizOverview`, `QuizSet`, `QuestionCard`, `ChapterHeader`, `TableOfContents`, `ReadingProgress`, `ReadingPosition`, `PageSearch`, `ComingSoon`.

**New:**

| Component | What it is |
|---|---|
| `AppShell` | sidebar / drawer / top bar / bottom bar per breakpoint (§2.2) |
| `SubjectSidebar` | Home + subjects ranked by deadline, current subject expanded with its sections |
| `SubjectMenu` | the section list (sidebar), section tabs (tablet), `BottomTabs` (phone) |
| `SubjectCard` | Home's per-subject sheet-card with index tab: countdown, due + Review, today's items, one progress line |
| `IndexTab`, `SubjectName`, `Mark` | the subject tab on a card's top edge · the subject name in its colour · the highlighter band (prose only) |
| `Countdown` | days left + date, or the goal when no date |
| `StatTile` | one labelled number (used sparingly; never a wall of tiles) |
| `ProgressMeter` | a labelled bar/segment for stage or deck progress (no rings) |
| `Flashcard` | front/back card with reveal, gestures |
| `GradeBar` | Again / Hard / Good / Easy with interval previews |
| `ReviewHeader`, `SessionSummary` | review session chrome and end screen |
| `DeckList`, `DeckRow` | decks with new/learning/due/learned |
| `TopicStats` | quiz accuracy per topic, weakest first |
| `RoadmapPath`, `RoadmapStage`, `TopicRow` | the roadmap drawing and its stage/topic lists |
| `PlanDayList`, `PlanDay`, `TaskItem`, `SlippedBanner` | plan |
| `EmptyState` | one sentence + one action, for every empty list |
| `ThemeToggle`, `ShortcutSheet`, `Toast`, `Menu`, `Sheet` | utilities |

## 8. Repo and Vercel

- Repo: **`meephuu/study-hub`** (public). Default branch `main`. Live: https://meephu-study-hub.vercel.app/ (Vercel project linked 2026-12-21).
- `.gitattributes`: `* text=auto eol=lf` (the first commit warned about CRLF).
- `vercel.json`:

```json
{
  "buildCommand": "npm run build",
  "outputDirectory": "dist",
  "framework": "vite",
  "rewrites": [{ "source": "/((?!assets/).*)", "destination": "/index.html" }]
}
```

Vercel serves real files (`/assets/*`, favicon) before rewrites, so only app routes fall through to `index.html`. **`/assets/*` is never rewritten** and has **no long cache header** (2026-12-21): with the old catch-all rewrite + `immutable`, a chunk requested while a deploy was still rolling out got `index.html` back and browsers kept it for a year (the Links page lost its styles). A missing asset now 404s, and Vercel's default caching (revalidate with ETag) applies. Build file names are `name.hash.ext` (`vite.config.ts`), which also moved every file to a new URL so no browser keeps a bad copy.
- **Deploys:** push to `main` → production; any other branch → **preview deploy** with its own URL and its own storage prefix (`studyhub-preview:v1:`). `vite.config.ts` sets `VITE_APP_ENV` from Vercel's `VERCEL_ENV`, so nothing is set in the dashboard; `index.html`'s theme boot script uses the same rule. Node 22 (`engines` in `package.json`).
- Env vars: none required in v1; reserved names in §6.3.
- Optional GitHub Action later: `npm ci && npm run validate && npm run typecheck && npm test` on PRs.

## 9. Build plan

Each milestone fits one session and ends with a local commit, `HANDOFF.md` update, and a check at 1280 px and 390 px.

| # | Milestone | Done when |
|---|---|---|
| **M0** | Scaffold: Vite + React 19 + TS + router, `.gitattributes`, lint rule for `localStorage`, fonts, theme tokens from `themes.ts`, `vercel.json`, scripts (`dev`, `build`, `typecheck`, `validate`, `test`, `preview`) | `npm run build` passes on an empty app; `CLAUDE.md` Commands filled |
| **M1** | App shell + ported components: **`ProgressStore` core + localStorage adapter** (moved up from M2, §11), `AppShell`, `SubjectSidebar` (static data), responsive behaviour, `[` collapse, theme toggle (light default, black dark), ported content components on a kitchen-sink page | sidebar/drawer/bottom bar correct at 1280 / 900 / 390; no horizontal scroll; dark mode black; theme + collapse survive a reload; root `DESIGN.md` written from the built shell |
| **M2** | Subject system + store extras: migrations + export/import, `defineSubject`, auto-discovery, content schemas, `validate` + content index, TOEIC skeleton (config, one draft chapter, one tiny set, one tiny deck, roadmap stub) | adding a dummy subject folder makes it appear; a broken JSON fails `npm run build` with a readable message; store unit tests pass |
| **M3** | Summary module: chapter list, chapter page (header, TOC, search, reading position, progress bar, callouts, widgets, floating panel), read tracking | a sample chapter reads like the template on desktop and phone; reading position survives reload |
| **M4** | Quiz module: set page, overview, topic stats, retry wrong, attempts history | answering, revealing, retry and stats work; content-hash "outdated" case tested |
| **M5** | Flashcards: FSRS glue, queue, limits, review session with keys + swipe, deck list/browser, flags | scheduler unit tests pass; a review session works one-handed at 390 px; day boundary 04:00 tested |
| **M6** | Roadmap + Plan: completion from stats, path view, plan generator (unit tested), today checklist, slipped handling, edit, rebuild; Home and Overview wired to `today()` / `stats()` | Home shows real countdowns, due counts and plan items from the TOEIC skeleton |
| **M7** | Deploy: Vercel project linked to `meephuu/study-hub`, preview + production, SPA deep links checked on the phone | `https://…vercel.app/toeic/flashcards` opens directly on the phone; preview deploy uses separate storage |
| **M8+** | TOEIC content sessions (format chapter, parts, decks, sets, links, roadmap) | per content rules; `validate` green |

## 10. How to add a subject (checklist for content sessions)

1. Pick a forever id (kebab-case, not reserved) → create `src/subjects/<id>/`.
2. Write `subject.config.ts`: title, short title, type, lang, colours: band, name (≥ 3:1 bold on white), ink (≥ 4.5:1 on white), ink-dark (on black), exam date (course) or goal (+ optional target date) (skill), study minutes/days, modules in menu order, sources.
3. Write `NOTES.md`: source documents (course: file list with what each covers; skill: references), exam scope/rules, what past exams stress.
4. Content: `chapters/*.mdx` (frontmatter §4.1, writing style in `CLAUDE.md`), `quiz/*.json`, `decks/*.json`, `roadmap.json`, `links.json` (each link opened and checked), images in `assets/`.
5. Custom widgets only if needed: `widgets/index.ts` exporting `mdxComponents` / `panelTabs` (and `collection` to show them on `/collection`), plus `widgets: () => import('./widgets')` in the config.
6. `npm run validate` → fix every error; `npm run dev` → check pages at 1280 and 390.
7. Update `HANDOFF.md` subject table; commit locally.

### How TOEIC fits (structure only, no content yet)

The TOEIC Listening & Reading test (format to be re-verified against ETS in the first content session and cited in the Overview):

| Section | Part | Name | Questions |
|---|---|---|---|
| Listening (~45 min, 5–495) | 1 | Photographs | 6 |
| | 2 | Question–Response | 25 |
| | 3 | Conversations | 39 |
| | 4 | Talks | 30 |
| Reading (75 min, 5–495) | 5 | Incomplete Sentences | 30 |
| | 6 | Text Completion | 16 |
| | 7 | Reading Comprehension (single + multiple passages) | 54 |
| **Total** | | | **200 questions, ~2 h, score 10–990** |

Mapping:

- **Overview**: target 600+, optional target date, the table above with ETS source, study settings.
- **Reading** (Summary module; first called Guide): `00-format`, one chapter per Reading part (`r5` … `r7-reading-comprehension`) with strategies and distractor patterns, grammar chapters for Part 5/6 (`g1-tenses`, `g2-word-forms`, `g3-prepositions`, …), a cheat sheet (`C`).
- **Flashcards**: business-vocabulary decks by theme (`vocab-office`, `vocab-finance`, `vocab-travel`, `vocab-hr`, `vocab-marketing`, `vocab-manufacturing`, …), `grammar-patterns`, `collocations`; `meaningTh` and examples on every card.
- **Quiz**: original sets tagged by `toeicPart` 5, 6, 7 (Reading); Listening sets (`listening-*`, `toeicPart` 1–4) belong to a video: `media.start` is a replay button.
- **Listening** (`links.json`): a section per Part 1–4 with a folded strategy block, checked videos played inside the site with an answer sheet or original questions beside them (see `docs/TOEIC-LISTENING.md`).
- **Roadmap** (example shape): format & baseline → Part 5 grammar core → vocabulary foundation → Part 2/3 listening patterns → Part 6/7 reading strategies → timed practice. Each topic links chapters, decks, sets and videos with hours.
- **Plan**: generated from that roadmap and the TOEIC study settings.

---

## Decisions I wasn't sure about

| Decision | Chosen | Alternatives |
|---|---|---|
| Framework | Vite SPA + React Router | Next.js (App Router) if SSR/server features are ever wanted |
| One sidebar with the subject expanded inside it | yes (saves width) | two rails side by side (subjects rail + section rail), or subjects in a top switcher |
| Phone navigation | bottom tab bar per subject (first 4 sections + More) | drawer only (fewer pixels used, more taps) |
| SRS algorithm | FSRS via `ts-fsrs` | SM-2 (own ~40 lines, more transparent), Leitner (simplest) |
| Day boundary | 04:00 Bangkok | midnight |
| Swipe grades | right = Good, left = Again, others buttons | 4-direction swipes, or buttons only |
| Markdown in JSON | compiled at build by a Vite plugin | raw HTML like the template; runtime markdown |
| Plan ownership | generated by the app, editable, slips shown not auto-moved | auto-reschedule every day; or Claude writes the plan as content |
| Plan buffer | last 10 % of days kept free | none; or fixed 7 days |
| Storage shape | one localStorage key per namespace + append-only logs | one key per record; IndexedDB from day one |
| Card state on sync | rebuilt from merged review log | plain LWW per card (simpler, can lose reviews) |
| ID stability check against `HEAD` in validate | yes, with `retired.json` | no check (rely on discipline) |
| "Read" rule for chapters | end reached for 3 s or manual | manual only |
| Topic accuracy shown | last attempt + first-try | last attempt only |

## 11. Changes during the build

Things that turned out differently in practice. Each was reported to Phu in the milestone summary.

| Milestone | Change | Why |
|---|---|---|
| M0 | `react-router` pinned to v7, TypeScript to 5.9, `katex` to 0.16.x | v8 and TS 7 are out, but the design names v7, and `typescript-eslint` only supports TS < 6.1; katex pin is a CLAUDE.md rule |
| M0 | The **store core moves from M2 to M1** | the shell's theme toggle and sidebar collapse must survive a reload, and feature code may not touch localStorage, so the storage layer has to exist when the shell is built |
| M0 | `index.html` has a 6-line boot script that reads the theme record from localStorage before the first paint | otherwise dark mode flashes white on load. It is part of the localStorage adapter (same key format) and lives outside `src/`, so the storage guard still holds for all feature code |
| M0 | The storage guard runs in **`npm run validate`** as well as ESLint | so a direct localStorage call fails `npm run build` (and the Vercel deploy), not only `npm run lint` |
| M0 | The theme generator emits the template's colour names (`--bg`, `--surface`, `--surface-2`, `--border`) next to the hub names, with the same values | ported components keep their CSS unchanged |
| M1 | `ProgressStore` gains `readLog`, `version`, `register` (migrations), `reset(prefix)`, `flush` and `bytesUsed` next to the §6 methods | `readLog` is needed by quiz attempts and the review log; `version` lets React hooks re-render cheaply; `reset` backs Settings → reset a subject; `flush` runs before export and on page hide |
| M1 | Dates use `Intl` with `Asia/Bangkok` (`src/lib/dates.ts`); `date-fns` is not installed | the few date operations needed (today with a 04:00 day start, add days, days between, short/long labels) are 60 lines; one less dependency |
| M1 | Subject discovery (`defineSubject`, `import.meta.glob` registry, `SubjectConfigSchema`) and the TOEIC config land in M1, not M2 | the sidebar, routes and bottom tabs need real subject configs; the static list would have been thrown away. M2 still adds the content schemas, the full `validate` and the TOEIC content |
| M1 | Module pages are lazy per module (`src/modules/pages.tsx`); a module without a page yet shows "Coming soon" with one sentence of what it will hold. `links` (Listening videos) shows Coming soon until it has a `links.json` | every section route works from day one, so deep links and the phone bottom bar can be tested in M1 |
| M1 | `/kitchen-sink` is a route (reserved id) showing every shared component | one place to check components at 1280 / 390, light and dark; not linked from the menu |
| M1 | "Coming soon" is English | CLAUDE.md: all UI text is English (the build prompt said "เร็วๆ นี้") |
| M2 | A content file's name must equal its id (`chapters/<id>.mdx`, `quiz/<id>.json`, `decks/<id>.json`) | makes a renamed id visible in the file tree and in git; one less thing to keep in sync |
| M2 | Shared MDX component names live in `src/components/content/mdxNames.ts` (plain data, `mdxComponents` is typed against it); subject widget names are read from `widgets/index.ts` → `export const mdxComponents = { … }` | `validate` runs in Node and can't import React components or CSS modules |
| M2 | `npm run dev` runs `validate --no-fail` first | the content index exists in dev too, and a half-written content file doesn't stop the dev server; `npm run build` still fails on any error |
| M2 | Schema details beyond §4: quiz sets and decks may have `status` (draft/ready) and a set may name its `chapter`; question `images[].after` is `prompt` or `choices`; passages have `{ id, title?, text, images? }`; links have `kind: youtube | article | official | tool | other` and must be `https://`; `retired.json` entries are `{ id: 'card:vocab-office/agenda', at, why }` | needed to write real files; all optional except where §4 already required |
| M2 | Settings also has **Reset progress** (per subject or everything, with a confirm) | the store already had `reset(prefix)`; a clean slate per subject is needed when testing sample content and after re-taking a course |
| M2 | Export writes `lastBackupAt` to `app/settings`; an import keeps this browser's own date | "Last backup" should describe this browser's downloads, not the imported file |
| M2 | ETS's overview page (the TOEIC source) gives sections, times, question totals and part names, but **not** per-part counts or score ranges | the §10 table's per-part numbers and the 10–990 scale stay out of content until an ETS source for them is found (noted in `toeic/NOTES.md`) |
| M3 | A subject without `overview` in its `modules` opens its **first section** at `/:subject` | Phu (2026-12-21): each subject has its own set of pages, chosen when the subject is set up; Summary is the main part for most |
| M3 | Draft chapters open in `npm run dev` (marked "Draft"); in a build they stay "Coming soon" | content can be checked in the real reader while it is written, without showing unfinished pages on the live site |
| M3 | The content index carries each chapter's `accent`, `lang` and `sources` | the list badge and the chapter header need them before the chapter's MDX chunk loads |
| M3 | **Chapter menu column** next to the main sidebar on every Summary page (desktop ≥ 1100): section name + "N of M read", lessons, extras, read ticks; the open chapter expands to its numbered sections ("On this page"). No right-hand TOC column. Below 1100 the same menu sits in the drawer under the Summary section. Built on a generic shell slot (`components/layout/SubNav.tsx`) other modules can use | Phu (2026-12-21): "more menu next to main menu which is chapter menu", sections inside it (like the template) |
| M3 | Tablet **and** phone also show "On this page" as a collapsible box at the top of the chapter | quick jump without opening the drawer |
| M3 | Collapse buttons are chevrons: `‹` in the sidebar, a round `›` to bring it back (the `[` shortcut stays). Collapsing hides only the main sidebar; the chapter menu stays | Phu (2026-12-21) |
| after M7 | Collapsed sidebar = **thin icon rail**, not hidden (the round floating `›` is gone; `›` sits at the top of the rail) | Phu (2026-12-21) |
| after M7 | **Motion, smooth and quick (~0.25 s)**: next/previous section slides in from that side, another subject or page rises in; the sidebar's "you are here" mark glides between sections; sections drop in when a subject opens; collapse/expand animates the width and fades the contents. All off with prefers-reduced-motion. Helpers in `src/components/layout/motion.ts` | Phu (2026-12-21) |
| M3 | Reading position is saved at most every 400 ms while scrolling; the top inset counts the tablet section tabs too | fewer store writes; positions on tablets landed under the sticky tabs |
| M4 | Quiz prose (Markdown + `$math$`) is rendered to HTML **at build time** by a Vite plugin (`scripts/vite/quizSets.ts` → `virtual:quiz-sets`, one lazy chunk per set) | no Markdown/KaTeX code ships to the browser; a broken set file only stops that set from loading (and `validate` fails the build anyway) |
| M4 | Answer record is `a:<set>/<q>` = `{ attempts: [{ pick, correct, at, h }], open? }`: `h` = hash of the choices + accepted answers (a reworded prompt or explanation keeps old answers valid); `pick: []` = "Show answer"; `open` = "Try again" / "Redo set" shows the question as unanswered but keeps the history | §5.2's "content hash" made concrete; attempts are never deleted, so first-try accuracy and later the dashboard stay honest |
| M4 | Set and retry pages are **focus** pages (no sidebar, top bar or bottom tabs) via `useFocusMode()` (`components/layout/focus.ts`), because they live inside the Quiz module's own `<Routes>`; the shell hides its chrome instead of remounting | the route-handle `focus` flag can't reach nested module routes |
| M4 | The all / unanswered / wrong filter moved from the overview onto each set page; the overview has a topic picker for "Retry wrong answers"; the topic table counts set `topic` **and** question tags (tags shown as `#tag`), top 8 then "Show all" | one filter per page; tags are what make "weak at passive voice" visible |
| M4 | `<QuizSet id="…" />` in a chapter is checked by `validate` (must be a set of the same subject); the set id `retry` is reserved | `/:subject/quiz/retry` is the retry session's URL |
| M5 | Card states are **rebuilt from the review log in memory** on every change (no `c:<deck>/<card>` cache) and today's counters come from the log too (no `day:` counters); `day:<YYYY-MM-DD>` only holds `{ extraNew }` ("Study more") | the log is already the source of truth (§6.3); replaying it is a few ms even after a year, and there is nothing to keep in sync after an import/merge. A cache can come back if the log ever gets slow |
| M5 | FSRS runs **without fuzz** (`enable_fuzz: false`), short-term learning steps on | the same log must always give the same states on every device |
| M5 | Undo appends `{ undo: <log id> }` to the log instead of deleting the review | the log stays append-only, so undo syncs like any other entry |
| M5 | Flags are one record per card, `f:<deck>/<card>` = `{ at, note? }` (not one `flags` record); the deck list shows them with a "Copy list" button for the next content session | per-card records merge cleanly (last write wins per card) |
| M5 | New-card limits: per deck = deck `newPerDay` else the subject's `flashcards.newPerDay` (default 20); the subject value is also the daily total. "Study more" adds 10 to both for that day. Reviews: 200 a day (constant for now, no setting yet) | §5.3 "deck newPerDay else subject default, also capped by a subject total", made concrete |
| M5 | Learning cards due within 20 min are shown early when nothing else is left (Anki's "learn ahead"); a card is never shown twice in a row when there is another | otherwise a session ends with "come back in 3 minutes" |
| M5 | Phone: Show answer / grade buttons are pinned to the bottom of the screen; tap = reveal, swipe right = Good, left = Again. Keys: Space/Enter show, 1–4 grade (Space = Good after reveal), Z undo | §5.3 thumb zone |
| M5 | Deck list adds a "Next 7 days" due strip; the deck id `review` is reserved (checked by `validate`) | `/:subject/flashcards/review` is the session URL |
| M6 | Each module has a synchronous `stats.ts` (`summaryStats`, `quizStats`, `flashStats`) and `src/modules/stats.ts` puts them together (`subjectProgress`, `useSubjectProgress`, `useSubjectsProgress`), instead of a `defineModule({ stats, today })` registry | three modules don't need a plugin system; one place builds a subject's progress for Roadmap, Plan, Home and Overview |
| M6 | Roadmap quiz criterion uses the **current** score (latest answer per question, by the index's question hashes), not the best ever; a deck is "learned" when its cards reach stability ≥ 21 days (default 90 % of cards) | a topic stays done only while the knowledge does; the index carries `questionHashes` per set so stats need no set chunks |
| M6 | The content index now also holds each quiz set's `questionHashes` and each link's `url`; opened external links are saved as `o:<link>` in `<subject>/links` | link criteria ("watched") and quiz scores computable on Home without loading content |
| M6 | Manual roadmap overrides are `manual:<topic>` = `true` / `false` in `<subject>/roadmap` ("Mark done" / "Not done yet"; "Use the ticks again" deletes it) | a topic can be done by judgement, or kept open against the ticks |
| M6 | Plan: one record `plan` in `<subject>/plan` (`{ generatedAt, settings, roadmapKey, deadline, days, edited, fit }`) plus `m:<task>` marks (`done`, `skipped`). Topic hours not covered by sized tasks become a "Practice: <topic>" task (≥ 5 min). A plan always starts today; rebuilding keeps past days, and edited days when asked. Unfinished past tasks show as **Slipped** and never move by themselves | §5.5 made concrete; past days stay as history |
| M6 | Plan sizes: 1 min per question, 1.2 min per new card, 10 min per link without minutes, 8 s per due card for the daily review task; at most one new-card chunk per deck per day; a task is split only when it is longer than a whole day; last 10 % of study days are review time (when there are ≥ 5). "Needs ~X min/day" is the smallest value that fits, found by re-running the generator | numbers are first guesses, all in `generate.ts` constants |
| M6 | Plan ticks for chapters / quiz / new cards come from progress (chapter read, set answered, cards first seen that day per deck); links, practice and custom tasks are ticked by hand | the checklist matches what was really done without double bookkeeping |
| M6 | Home and Overview share `TodayItems` (`src/modules/today.tsx`): due cards + Review, slipped count + "Move to today", today's tasks (checkable), progress line. Overview's Continue = last unfinished chapter, else the plan | one "today" block, two places |
| after M6 | `/kitchen-sink` became **`/collection`** (first called Gallery), linked in the sidebar footer, full-width masonry card grid in every part (Phu, 2026-12-21): chapter components live with their MDX (Copy buttons), app UI parts, study tools (question card, flashcard), page templates with screenshot previews (`npm run shots` → `public/collection/`, click opens bigger), and copy-paste snippets for every content file (`src/app/pages/collection/`). `/kitchen-sink` and `/gallery` redirect; both and `collection` are reserved ids | one place to check components and to start a new subject's files; snippets in `samples.ts` must follow the schemas |
| after M7 | Subject widgets on `/collection`: `SubjectWidgets` gained an optional `collection` list (`{ name, title, note?, code? }`, `name` = key in `mdxComponents`); the Collection page loads every subject's `widgets()` lazily and shows each listed widget live with its MDX, under a new **Subject widgets** part. First user: TOEIC (`TenseTimeline`, `ClueFinder`, `SentenceSplitter`), 2026-12-21 | Phu wants every component in the Collection; the page stays subject-agnostic (it reads whatever a subject lists) |
| after M7 | TOEIC Listening design (Phu, 2026-12-21; spec `docs/TOEIC-LISTENING.md`, not built yet): section labels Guide → **Reading**, Listening videos → **Listening** (ids and URLs unchanged); the Links module gains optional `sections` (with a Markdown intro), `tags`, `youtube` and `quiz` per link, a video page `/:subject/links/:id` with an embedded player (`youtube-nocookie`) and the linked quiz beside it; quiz sets gain optional `kind: 'answer-sheet'` and set-level `media`; question `media.start` becomes a replay button. Listening strategy lives on the Listening page, not in chapters. Study plan turned off for TOEIC for now | Phu wants one Listening page with practice + quizzes; reusing quiz progress keeps retry, topic stats and roadmap ticks working; all new fields are generic and optional, so Y3T1 Final's links page is unchanged |
| after M7 | TOEIC Listening built (2026-12-21): **done rule** for a link = Mark done (`d:<id>` in `<subject>/links`), or its quiz fully answered, or (no video) opened (`o:<id>`); minutes this week = `minutes` of items done since Monday; quiz average = right / answered over linked sets. **Answer sheet** marks live in `<subject>/quiz` → `sheet:<set>` until Check answers, which records normal attempts (so retry, topic stats and roadmap ticks just work). **Chips** come from the data: one per section (matches the section or any of its `tags`), one per tag not owned by a section, plus Has quiz; the filter is in the URL (`?f=`). **Video page layout** uses a container query (side by side at ≥ 820 px content width) so the sidebar state doesn't matter; below 768 px the player is sticky under the top bar. `LinksPage` routes: index = practice list when the subject has `sections`, else the old grid (Y3T1 unchanged). Roadmap stage `s8-listening` placed before Review (array order; id says 8). YouTube embeds need a page referrer (opening an embed URL directly shows Error 153; inside the site it plays). **Full-test sheets**: one 100-row set per test; each question carries `toeicPart` and `section` ("Part 2 · Question–Response"), and `AnswerSheet` shows a heading where `section` changes; the row number comes from the prompt ("Question 7"), else the position; Part 3–4 rows replay from the start of their conversation (one `media.start` shared by the three questions). On tablets (768–1099 px) the sticky player sits below the top bar + section tabs | spec `docs/TOEIC-LISTENING.md`; everything generic and optional, no TOEIC words in module code |
