# Study Hub – Vision

The long version of `CLAUDE.md`: why the app exists, how Phu will use it, what each module must do, what it won't do, and how we'll know it worked.

## 1. Why

Until now every course got its own summary site, built from `exam-summary-template` (Network final, Dis-Sys final, CEM II stats before that). That worked well for reading, but:

- every site is a fork: a fix or a new feature (page search, quiz explanations, highlighter bold) has to be copied by hand into the template and the other sites;
- each site only *summarises*. Studying also needs memorising (flashcards), practising (quiz, later mock exams), and planning (what to do today so that the deadline is met);
- self-learning goals like TOEIC don't fit the "course + slides + exam" shape at all.

Study Hub is **one app** with **one component library** in which every study tool is a **shared module**. A subject is just data: turn modules on, supply content, done.

## 2. Goals

1. **One place to study everything.** Courses and skills side by side, same look, same tools.
2. **Adding a subject is content work, not code work.** New folder + config + content. New UI code only for a custom widget.
3. **The app tells Phu what to do today.** Due flashcards and today's plan tasks, across subjects, on the first screen.
4. **Trustworthy content.** Courses: only from the real documents. Skills: researched, cited, original questions, every answer checked. Schemas catch broken content at build time.
5. **Works on laptop and phone.** Same URL, comfortable on a 390 px screen, progress kept per browser in v1 and synced later without touching feature code.
6. **First real result: TOEIC L&R 600+.** No fixed test date for now; the subject can get a target date later.
7. **Each subject can look like itself.** Shared components, but a subject may set its own accent/palette, display font and prose style (as Network and Dis-Sys did), on a light (white) default theme with an optional black dark mode.

## 3. How Phu uses it, day to day

**Morning (phone).** Opens the site. Home shows *Today*: "TOEIC: 35 cards due · Plan: Part 5 grammar set 3 + Listening Part 2 practice video · Day 12 of the plan". Taps the flashcard count, reviews on the bus.

**Study block (laptop).** Opens TOEIC → Study Plan, sees today's tasks. Each task links to the thing to do: a Summary chapter to read, a question set to do, a deck to learn. Finishes them; ticks them off (or they tick themselves when the linked set is done). Wrong quiz answers can become flashcards.

**Before a uni exam (laptop).** Opens the course → Summary chapters (same reading experience as the old sites: table of contents, reading position, find-in-page, widgets, floating reference panel) → chapter quiz → Cheat Sheet the night before.

**Weekly.** Looks at the Roadmap: which milestones are done, which is next, whether the plan is still on time. If a day was missed, the plan shows what slipped and Phu reschedules.

**Authoring (Claude Code).** Phu asks Claude for a new chapter, deck or question set. Claude researches or reads the sources, writes MDX/JSON in the subject folder, runs the schema check and the build, checks desktop + phone, commits, updates `HANDOFF.md`.

## 4. User stories per module

### App shell and Home
- เปิดเว็บตอนเช้าแล้วเห็นว่าวันนี้ต้องทวน flashcard กี่ใบ และแผนวันนี้มีอะไร (across all subjects, nearest deadline first).
- As Phu, I see every subject in the global sidebar with its type, deadline countdown and accent colour, and switch subject in one tap.
- As Phu, inside a subject I see only that subject's sections (e.g. TOEIC: Overview, Summary, Roadmap, Study Plan, Flashcards, Quiz).
- As Phu on the phone, the sidebar is a drawer and nothing scrolls sideways.
- As Phu, a link I copy from the laptop (e.g. a chapter or a question set) opens the same page on the phone.
- As Phu, the app opens where I left off (last subject / last chapter), like the old sites.

### Overview (per subject)
- As Phu, I see what the subject is, the target or exam date, days left, the format of the exam (e.g. TOEIC parts, timing, scoring, with sources), and a short "how to use this subject" guide.
- As Phu, I see my headline progress: chapters read, cards learned, quiz accuracy, plan on time / behind.

### Summary
- As Phu, I read MDX chapters with the template's reading tools: numbered sections, table of contents, reading progress bar, remembered reading position, find-in-page (also inside hidden solutions), collapsible sidebar, callout boxes, figures, math, widgets.
- As Phu, each chapter says where it comes from (slide file / cited sources).
- As Phu, I can open a floating reference panel the subject defines (formula tables, calculators; for TOEIC maybe a grammar quick-reference).
- As Phu, chapters not written yet show as "coming soon" instead of disappearing.

### Quiz
- As Phu, I answer multiple-choice questions and see right/wrong immediately with a detailed explanation.
- As Phu, I filter to unanswered / wrong questions, retry a set, reveal a whole set to read the answers without scoring.
- As Phu, a question set can sit at the end of a chapter or on the subject's quiz page, sharing the same answers.
- As Phu, TOEIC questions follow the real part formats (Part 5 incomplete sentences, Part 6 text completion, Part 7 reading passages). Listening is **not** in the quiz in v1: Listening practice is a list of checked YouTube links (per part), used from the Roadmap and Study Plan.
- As Phu, I can send a wrong answer's key point to a flashcard deck (nice to have in v1).
- Later: the same questions feed a **timed mock exam** (time limit per section, no feedback until the end, score estimate only if a sourced conversion exists).

### Flashcards (spaced repetition)
- As Phu, I review due cards: see the front, reveal the back, grade myself (e.g. Again / Hard / Good / Easy), and the next due date is scheduled by an SRS algorithm.
- As Phu, I learn a limited number of new cards per day (configurable per deck) so reviews don't pile up.
- As Phu, I see per deck: new / learning / due today / mature.
- As Phu, TOEIC cards cover vocabulary (word, part of speech, meaning, example sentence in a business context, collocations) and common grammar patterns.
- As Phu, reviews work one-handed on the phone; keyboard shortcuts on the laptop.
- As Phu, editing a card's text in the repo keeps its review history (stable ids).

### Roadmap
- As Phu, I see the path from now to the target as ordered stages with milestones (e.g. "Know the test format → Part 5 core grammar → Part 2 response patterns → Part 7 skimming → full timed practice"), each linking to the chapters, decks and sets that cover it.
- As Phu, I see which milestones are done (from progress) and which is next.
- Each milestone states what "done" means (e.g. "≥80% on Part 5 sets 1–3").

### Study Plan
- As Phu, I see a calendar/day list with concrete tasks per day, sized to the study time set **for that subject** (each subject has its own time budget). With a target/exam date the plan runs up to it; without one it runs at a steady pace.
- As Phu, a task can point to an external resource (e.g. a YouTube listening video) as well as to a chapter, deck or question set.
- As Phu, I tick off tasks; tasks linked to a quiz set or a deck can complete themselves.
- As Phu, if I miss a day, I see what slipped and can push it forward without rewriting the plan by hand.
- The plan is written by Claude as data (dated tasks) in v1; the app renders and tracks it, it doesn't invent it.

### Storage and sync
- As Phu, my progress survives reloads and is kept per subject and per module.
- As Phu, I can export my progress to a file and import it on another device (the bridge before cloud sync – confirmed by Phu).
- Later: I log in and progress syncs between laptop and phone; feature code doesn't change, only the storage adapter.

### Authoring (for Claude)
- As Claude, I add a subject by creating `subjects/<id>/` with a config and content, with no edits to shared UI.
- As Claude, the build fails with a clear message when content breaks a schema (missing answer, duplicate id, unknown deck, bad date, missing source on a skill subject).

## 5. Non-goals

- Not multi-user, not a product: no sign-up flow, sharing, roles or admin in v1 (login only arrives with cloud sync, for one user).
- No content written in the browser (no CMS, no card editor). Content is authored by Claude in the repo.
- No AI calls at runtime. All generation happens at authoring time.
- No single-file offline build and no hash routing (those were for offline single-course sites). No offline mode / PWA (Phu doesn't need it).
- No audio hosting or text-to-speech for Listening in v1; links to existing videos instead.
- Not a replacement for official materials: no copied ETS questions, no copied prep-book content, no fake score predictions.
- No native app; a responsive web app (maybe installable later).
- Migrating Network / Dis-Sys and their ~40 custom widgets is not part of v1, but nothing in v1 may block it.

## 6. What success looks like

**For TOEIC (the first real test)**
- Phu sits the TOEIC L&R and scores **600+**.
- Phu used the app on most days before the test: flashcard reviews done, plan tasks ticked.

**For the app**
- Adding a second subject (e.g. migrating Dis-Sys) needs no change in shared modules beyond porting its custom widgets.
- Every page usable at 390 px; Home answers "what do I do today" in one glance.
- Content build check catches broken data before deploy; no wrong answer key found by Phu in a question set.
- Swapping localStorage for a backend touches only the storage adapter (verified by the storage interface having no localStorage leaks in feature code).

## 7. Language and look

- **UI is English** everywhere (menus, buttons, labels, callout titles).
- **Content language is chosen per subject** (Thai or English), and a chapter may override it.
- **Theme:** light (white) is the default, dark (black background) is available. A subject can bring its own content style (palette, per-chapter accents, display font, highlighter bold) without forking shared components.

## 8. Timeline

Phu set no date pressure for now (2026-12-20): v1 is built properly, module by module, rather than rushed for a test date. The TOEIC subject keeps an optional target date in its config.
