# CLAUDE.md – Study Hub

**Study Hub** is the personal study web app of Meephu (Phu, Computer Engineering, Chulalongkorn University).
One site for everything Phu studies: university courses (midterms / finals) and self-learning goals (first one: **TOEIC**).
It replaces the one-site-per-course sites built from `exam-summary-template` with one app, one shared component library and more study tools than summaries.
Talk to Phu in **English** · latest status is in `HANDOFF.md` (always read both) · longer background in `docs/`

- Local folder: `D:\Work-Uni\hobby\study-hub\web`
- GitHub: https://github.com/meephuu/study-hub · Deploy: **Vercel**, live at https://meephu-study-hub.vercel.app/ (push to `main` = production deploy)
- One user (Phu) on laptop **and** phone · progress lives in the browser for now (see Storage) · online only (no offline/PWA)

| Doc | What's in it |
|---|---|
| `docs/VISION.md` | goals, daily use, user stories per module, non-goals, success |
| `docs/DESIGN.md` | architecture: stack, routes, subject system, schemas, modules, storage, visual direction, build plan |
| `docs/mockup/index.html` | static mockup of the chosen look (open in a browser; desktop + phone + dark) |
| `PRODUCT.md` | product brief for design work (impeccable) |
| `docs/TEMPLATE-NOTES.md` | every template component/feature: keep / adapt / drop, and why |
| `HANDOFF.md` | status, next step, open questions, session log |

## Glossary

| Term | Meaning |
|---|---|
| **Hub** | the whole app: global sidebar (Home + subjects) and the pages inside it |
| **Subject** | one thing Phu studies, e.g. `toeic`, `network`. Has a type (`course` / `skill`), a config and content. Adding one = a folder + config + content |
| **Module** | a shared study tool: Overview, Summary, Quiz, Flashcards, Roadmap, Study Plan (later: Mock Exam, Dashboard, Notes). Generic UI code, no subject knowledge |
| **Section** | one entry in a subject's own menu = a module turned on for that subject, with that subject's data |
| **Chapter** | one MDX page of the Summary module (the old "บท"). Courses: follows the syllabus. Extra pages (cheat sheet) are chapters in the `extra` group |
| **Question set** / **Question** | a group of quiz questions (old `QuizSet`) / one item with choices, answer(s) and explanation |
| **Deck** / **Card** | a group of flashcards / one front–back card. Reviewed with spaced repetition |
| **Review** · **Due** | one graded look at a card · a card whose next review date has come |
| **Roadmap** | the ordered stages/milestones from where Phu is now to the target ("what, in what order") |
| **Study Plan** (Plan) | dated tasks, day by day, that walk the roadmap before the deadline ("what, on which day") |
| **Today** | the Home view: due cards across subjects + today's plan tasks |
| **Target** | what a skill subject aims for, e.g. TOEIC L&R 600+. Target date optional. A course has an **exam date** instead |
| **Study time** | how much time Phu gives a subject (per subject, set in its config); the Study Plan sizes days with it |
| **Source** | where content comes from: course documents (slides, past exams) or cited references (ETS, …) |
| **Content** vs **Progress** | content = written by Claude, lives in the repo, checked by schemas at build · progress = Phu's answers, reviews, check-offs, reading position; lives in the storage layer |
| **Storage layer** | the one interface feature code uses to read/write progress. v1 adapter: localStorage. Later: Supabase + login |
| **Widget** | a custom interactive component (simulator, calculator). Shared ones live in the library, subject-only ones in the subject folder |

## Subject types

- **`course`** – a university course with an exam date and **source documents** (slides, past exams, homework). Chapters follow the syllabus. Content must come from the real documents: no invented examples or numbers. An added example must be computed and checked before it goes in.
- **`skill`** – a self-learning goal with a target (score + date). Content comes from research and **must cite reliable sources** (e.g. ETS for the TOEIC format and scoring). Every practice question is **original** (never copied from ETS or prep books) and every answer is checked.

## Scope

**v1 (build now)**
- App shell: global subject sidebar, per-subject section menu, Home (Today)
- Modules: Summary (MDX chapters, ported from the template), Quiz (ported), Roadmap, Study Plan, Flashcards with spaced repetition
- First subject: **TOEIC Listening & Reading**, target **600+**. No date pressure for now: build v1 properly, the target date is just an optional config field
- Listening practice in v1 = **curated YouTube links** (no audio files, no TTS); Reading practice = original question sets
- Deployed on Vercel · progress in localStorage behind the storage layer · **export / import progress file** as the cross-device bridge until sync

**Later (design for it, don't build it)**: timed mock exam · progress dashboard · cloud sync + login (Supabase) · migrating the Network and Dis-Sys sites into the hub · highlights / notes.
"Design for it" means: leave the seam (an interface, a config field, a stable id), not the feature.

## Content rules

- **IDs are forever.** Progress is keyed by subject / card / question / chapter id. Never rename or reuse an id; add a new one and retire the old.
- Content is data: MDX for prose, JSON (or a generator script, like Dis-Sys `scripts/make_quiz.py`) for questions, cards, roadmap and plan. Everything must pass the build-time schemas.
- Course: cite the source file (and slide/page) for each chapter; copy examples and past-exam questions faithfully, with answers.
- Skill: every factual claim about a test/format/score has a source in the content's `sources`; prefer the official body (ETS) over prep sites.
- Generated practice questions: original wording, one clearly correct answer, an explanation of why each wrong choice is wrong, checked twice before commit.
- Don't fake precision: no invented statistics, score conversions or "average improvement" numbers.
- External links (e.g. YouTube listening practice): open each link and check it plays and matches what the text says before adding it; prefer official or well-known channels; never link to pirated material.

## Writing style (carried over from the template – open a finished chapter and copy its feel)

- **Content language is per subject** (`th` or `en` in the subject config; a chapter may override). Thai content: easy prose, technical terms in English in parentheses. English content: plain, short sentences. Either way: understandable by someone who never took the class, intuition before formulas.
- Chapter `title` in **English**, `subtitle` = short name for the menu.
- `##` = main sections (numbered + table of contents automatically, never number by hand) · `###` = sub-topics.
- Boxes: `<Def>` definition · `<Example>` worked example (working hidden in `<Solution>`) · `<Warn>` common mistake · `<Tip>` exam tip · `<Compare>/<CompareItem>` side-by-side.
- Pictures that you must see to understand: `<Figure src caption>`. Widgets only where seeing it really helps (2–3 per chapter max).
- Secondary topics: complete but very short. Phu prefers the core ideas, pictures and toys over exhaustive text.
- End a chapter with a summary table + a "next chapter" `<Tip>`, then the chapter's question set (exam-style MCQ with detailed explanations).

### MDX pitfalls (still apply)
- Escape `<` and `{ }` outside math (`\<`) or put them in `$…$`.
- Blank line before/after content inside a component; never indent with spaces.
- `title="…"` is plain text, no math.
- GFM tables: no `|` inside math (`\mid`, `\lvert…\rvert`) · `%` in math is `\%`.
- Pin `katex` to 0.16.x to match `rehype-katex`.

## Coding conventions

- **Vite + React 19 + TypeScript (strict) + MDX + KaTeX, client-side SPA with React Router v7**, on Vercel with an SPA rewrite (Next.js was allowed but not chosen: see `docs/DESIGN.md` §1). Folder layout: `docs/DESIGN.md` §3. Content checked by zod schemas; SRS = FSRS (`ts-fsrs`).
- Look: **Highlighted Sheet** (`docs/DESIGN.md` §7): subjects as sheet-cards with a highlighter index tab, highlighter used sparingly, Google Sans everywhere.
- **Modules never know about a specific subject.** A subject never contains generic UI; only an optional `widgets/` folder for custom widgets.
- **Feature code never touches `localStorage`.** Always go through the storage layer; keys are namespaced per subject and module (replaces the old per-site `storagePrefix`).
- Real URLs (one per subject section), not hash routes; they must work on refresh and when shared to the phone.
- Colours are CSS custom properties (hex) from the theme; canvas/SVG reads them with `cssVar()`, never hard-coded.
- Theme: **light (white) by default**, dark mode available (black background). Each subject may have its **own content design style** (accent/palette, display font, prose tweaks like the highlighter bold) through its config, without forking shared components. Per-chapter accent still supported.
- CSS Modules per component; shared tokens in the theme. Fonts: Google Sans (Thai/Latin/Greek) self-hosted.
- Mobile first: no horizontal scroll at 375–390 px; tap targets usable with a thumb.
- Dates are local **Asia/Bangkok**; store as ISO `YYYY-MM-DD` (days) or ISO timestamps (events).
- Comments, identifiers and **all UI text in English** (menus, buttons, callout labels like "Definition", "Watch out"). Only content follows the subject's language.

## Commands

Run in `web/` (Node 22+, plain npm on Windows):

| Command | What it does |
|---|---|
| `npm run dev` | `validate --no-fail` (writes the content index, prints errors without stopping) → Vite dev server on http://localhost:5173 |
| `npm run build` | `validate` → `typecheck` → `vite build` into `dist/` (Vercel runs this; any failure stops the deploy) |
| `npm run typecheck` | `tsc --noEmit` (strict) |
| `npm run validate` | storage guard (no direct localStorage outside `src/lib/store/adapters/`), every subject's config + content against the zod schemas, cross-refs, unknown MDX tags, id stability vs the last commit (`retired.json`), writes `src/generated/content-index.json` |
| `npm test` | vitest: pure logic (theme helpers now; store, scheduler, plan generator later) |
| `npm run lint` | ESLint (typescript-eslint, react-hooks, the localStorage rule) |
| `npm run preview` | serve `dist/` on http://localhost:4173 (falls back to `index.html` for app routes, like the Vercel rewrite) |
| `npm run shots [-- <url>]` | with the app running (default http://localhost:5173), screenshots every page template in light and dark into `public/collection/<page>.webp` / `<page>-dark.webp` for the Collection page (uses installed Chrome / Edge, fresh profile, 1280 × 800); re-run after a page changes |
| `npm run shots:links [-- <subject>]` | screenshots every external link that has an `image` in a subject's `links.json` (e.g. the Y3T1 Final summary sites) into `public<image>`; re-run when a linked site changes |

Browser checks from Claude's built-in browser use `.claude/launch.json` in the session folder (`preview` / `dev`).

## Claude workflow

1. Read `HANDOFF.md` first. Talk to Phu in English; keep summaries short.
2. Don't guess on anything that changes the design: ask, and write the answer into the right doc.
3. Content work: read sources (course) or research with citations (skill) → write → run validation/build → check pages at desktop 1280 px and phone 390 px (no `.katex-error`, no horizontal scroll, widgets look right, numbers match the source).
4. **Git: commit locally; push only when Phu says OK** (a push to `main` deploys to production; Phu doesn't want to pull). Commit only files you changed; leave files Phu is editing alone. End messages with the `Co-Authored-By` line. An OK covers that one push, not later ones.
5. **Update `HANDOFF.md`** at the end of every work chunk: status table, what changed, what's next, ideas parked.

## Decisions Phu already made (from the earlier sites)

- No icon next to the site name in the sidebar (the icon is only the favicon).
- Dark mode uses a **black** background (`--bg: #000000` / near-black). In the hub, light is the default and dark is the option.
- One accent colour per chapter is welcome (Network: yellow → lime → green; Dis-Sys: Phu's own palette). `<Tip>` blue in Dis-Sys.
- Bold text / `<mark>` as a highlighter band in the accent colour (Dis-Sys).
- Every chapter ends with ≤10 exam-style MCQs with detailed explanations, plus a Cheat Sheet and an all-questions page.
- Course chapter numbers can follow lecture numbers (Dis-Sys 8–13, homework as `A`).
- Parked idea: highlight text by right-click (needs a backend to sync) → now "highlights/notes" in Later.
