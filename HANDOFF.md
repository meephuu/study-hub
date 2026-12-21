# HANDOFF – Study Hub

Read this before working in a new session (for Claude and for Phu) · update it at the end of every work chunk.

## Status

| Phase | What | Status |
|---|---|---|
| Understand | read the template + Network + Dis-Sys, write `CLAUDE.md`, `docs/VISION.md`, `docs/TEMPLATE-NOTES.md`, this file | ✅ |
| Design | `docs/DESIGN.md` + `docs/mockup/index.html`; look: Highlighted Sheet | ✅ approved 2026-12-20 |
| Build | milestones M0–M7 from `docs/DESIGN.md` §9 (table below) | 🟨 |

| Milestone | What | Status |
|---|---|---|
| M0 | Scaffold: Vite + React 19 + TS + router, fonts, theme tokens, storage guard, scripts, `vercel.json` | ✅ 2026-12-20 |
| M1 | Store core + app shell + ported content components | ✅ 2026-12-20 |
| M2 | Subject system, schemas, `validate`, export/import, TOEIC skeleton | ✅ 2026-12-20 |
| M3 | Summary module | ✅ 2026-12-21 |
| M4 | Quiz module | ✅ 2026-12-21 |
| M5 | Flashcards (FSRS) | ✅ 2026-12-21 |
| M6 | Roadmap + Plan; Home/Overview wired | ✅ 2026-12-21 |
| M7 | Deploy (GitHub `meephuu/study-hub` + Vercel) | ⬜ next |
| Docs | `docs/ADD-SUBJECT.md`, `docs/components.md`, `FEATURES.md`, next-session prompt | ⬜ |

Legend: ⬜ not started · 🟨 in progress · ✅ done. The same list is in Horizon (`.horizon/roadmap.md`).

### Subjects

| id | type | target / exam | modules | status |
|---|---|---|---|---|
| `toeic` | skill | TOEIC L&R 600+ (no date for now) | Overview, Flashcards, Quiz, Plan, Guide, Roadmap, Listening videos | 🟨 skeleton: draft `00-format` chapter, `part5-sample-1` (2 questions), `vocab-office` (3 cards), roadmap stage 1. Sample target: 1 chapter, ~30 cards, 10 questions, roadmap, plan |
| `network` | course | (final done) | Summary, Quiz | Later: migrate from `meephuu/network-summary` |
| `dis-sys` | course | (final done) | Summary, Quiz | Later: migrate from `meephuu/dis-sys-summary` |

## Next step

**M7 – Deploy**: first push to `meephuu/study-hub` (nothing pushed yet), link the Vercel project, preview + production, open `/toeic/flashcards` etc. directly on the phone (DESIGN §9). Before pushing, check that the temporary `demo` subject stays out (it is in `.git/info/exclude`).

## What's done

- **M6 (2026-12-21)**: Roadmap + Plan; Home and Overview wired. `stats.ts` per module (summary / quiz / flashcards) + `src/modules/stats.ts` (`subjectProgress`, hooks). `roadmap/completion.ts`: topic done from its links (chapter read, quiz ≥ 80 % current score, deck 90 % learned, link opened) or a manual override; stage = all topics. `/:subject/roadmap` = vertical path: Now, stage cards (done / current / later), topics with ticks per criterion, Mark done / Not done yet / Use the ticks again, links into the modules (external ones count as opened), goal card with countdown. `plan/generate.ts` (15 tests): work from the roadmap (or chapters + decks without one), study days before the deadline, 10 % review buffer, review minutes from the FSRS forecast, fit / need / finish. `/:subject/plan`: Build plan, fit line (on track · doesn't fit with "Use X min a day" / "Add <day>" · no date · exam passed), roadmap-changed banner, Slipped (Move all to today / Spread over next days / Skip), Today checklist (tick, open, Move to a day, minutes, Skip, Delete, add a task), week strip, next 14 days, settings + rebuild (keep edited days or not). Home: "N cards due across M subjects" / "All caught up", per card due + Review, slipped + Move to today, today's tasks, progress line. Overview: Today block + Continue, progress per module, goal + current stage. Checked in the browser (TOEIC + demo with Plan turned on): manual override, build, tick, move, slipped from an older day (injected) → Move to today on Home, doesn't-fit → Use 15 min a day → fits, 375 px (no horizontal scroll), dark. `npm run build`, 81 tests and lint pass.
- **M5 (2026-12-21)**: Flashcards module (`src/modules/flashcards`). `srs.ts` = pure scheduler: FSRS via `ts-fsrs` 6 (retention 0.90, no fuzz), study day from 04:00 Bangkok, states + today's counters rebuilt from the review log (undo entries skipped, removed cards ignored), queue (learning due → reviews most overdue first → new 1 per 4 reviews, learn-ahead 20 min), new limits per deck + subject total + "Study more", 200 reviews a day, 7-day forecast, interval labels. `/:subject/flashcards` = cards to study today (new / learning / review), catch-up banner over the limit, decks with new / learning / due / learned + Review per deck, next 7 days, reported cards with "Copy list". `/:subject/flashcards/review?deck=` = focus session: card with subject tab, reveal (tap / Space), back (meaning, Thai, example + Thai, notes), Again / Hard / Good / Easy with interval previews, keys 1–4, Z undo, swipe right Good / left Again, flag, buttons pinned to the bottom on phones, end screen (cards, Again %, time, tomorrow's count, Study more, undo). `/:subject/flashcards/:deck` = browser: search, filter all / new / learning / review / reported, state + next due, expand to see the card, flag. Saves log `log` (`{ card, rating, elapsedMs }` / `{ undo }`), `f:<deck>/<card>`, `day:<date>` in `<subject>/flashcards`. 15 scheduler tests (`srs.test.ts`, incl. the 04:00 boundary). Checked in the browser: limits (5 + 3 of 8 with two demo decks), keyboard session + undo, tap + swipe at 375 px (no horizontal scroll), end screen, Study more after reload, browser search + flag → reported list, TOEIC deck with Thai, dark mode. `npm run build`, 66 tests and lint pass.
- **M4 (2026-12-21)**: Quiz module (`src/modules/quiz`). Sets rendered from Markdown at build time by a Vite plugin (`scripts/vite/quizSets.ts`, `virtual:quiz-sets`, one lazy chunk per set). `/:subject/quiz` = overview: total score, per-set bars (Draft in dev, Coming soon in a build), "By topic" table (set topic + `#tags`, accuracy of latest answers and first-try accuracy, weakest first), topic picker + "Retry wrong answers (N)". `/:subject/quiz/:set` = focus page: instant feedback, explanation, several accepted answers, Show answer, Try again, Redo set, Show all answers (view only), filter all / unanswered / wrong, passages grouped with their questions (stacked on phones), image zoom, keys A–D / 1–4 + Enter. `/:subject/quiz/retry?topic=` = one question at a time from the last-wrong pool, round summary, "Retry the N left". `<QuizSet id>` in chapters (lazy, shares answers, checked by `validate`). Saves `a:<set>/<q>` = `{ attempts: [{ pick, correct, at, h }], open? }` in `<subject>/quiz`; `h` = hash of choices + answers, so an edited question shows "changed after you answered" and counts as unanswered. 13 new unit tests (`data.test.ts`). Checked in the browser with the demo subject: answering, score bar, retry by keyboard, stats after navigation, outdated case (edited a demo choice, reverted), chapter embed, 375 px (no horizontal scroll, 0 `.katex-error`), dark mode. Fixed a crash on opening a set (`useEffect(() => window.scrollTo(…))` returned a value in this browser). `npm run build`, 51 tests and lint pass.
- **M3 (2026-12-21)**: Summary module (`src/modules/summary`). `/:subject/summary` = chapter list (lessons + extras under the subject's headings, read state, "N of M read" meter, Continue / Start reading, Draft in dev, Coming soon in a build). `/:subject/summary/:chapter` = chapter page: big-number header with source line, Draft / Sample badges and callout legend; lazy MDX per chapter with the subject's widgets merged in and its floating panel; numbered sections; a **chapter menu column** next to the main sidebar (lessons, extras, read ticks; the open chapter expands to its sections), in the drawer below 1100 px, plus an "On this page" box on tablet / phone; reading progress bar; find in page (`/`, Ctrl F; searches closed solutions); reading position restored with a toast; read when the end stays on screen 3 s or "Mark as read" (undo with "Mark as unread", which also stops the timer for that visit); previous / next chapter; per-chapter accent. Saves `pos:<id>`, `read:<id>` `{at, how}` and `last` in `<subject>/summary`. Unknown chapter → "Chapter not found" with a link back. A subject without Overview now opens its first section. Checked with a temporary 4-chapter test subject (removed): 1280 / 1200 / 390 px, light + dark, position restored exactly after reload, auto-read after 3 s, unread sticks, TOC jumps land under the sticky bars, no horizontal scroll, 0 `.katex-error`, no console errors; `npm run build`, 38 tests and lint pass.
- **M2 (2026-12-20)**: zod schemas for chapter frontmatter, quiz sets, decks, roadmap, links, `retired.json` and the progress file (`src/lib/content/schemas.ts`). `npm run validate` now checks every subject (config, content, sources, roadmap refs, passages, images, answer indexes, unknown MDX tags, file name = id), compares ids with the last commit (lost ids fail unless retired), and writes `src/generated/content-index.json`; checker logic in `scripts/content/check.ts` with 15 tests. Module record schemas registered at startup (`src/app/storeSchemas.ts`). Settings: export (`study-hub-progress-YYYY-MM-DD.json`, "Last backup" line, storage used), import (summary sheet, Merge / Replace with an automatic backup first, clear error for a wrong file), reset per subject or everything. TOEIC skeleton + `NOTES.md` with the ETS source (checked 2026-12-20). Checked: a dummy subject folder appears in sidebar/Home/routes by itself; broken JSON, an unknown MDX tag and a bad answer index each fail `npm run build`; export → reset → import (merge, replace) round trip in the browser; 1280 + 390, light + dark, no console errors.
- **M1 (2026-12-20)**: storage layer (`src/lib/store`: `ProgressStore` with records `{v,u,d?}`, append-only logs, 100 ms debounced writes, migrations with backup, last-write-wins merge, export/import, reset; localStorage + memory adapters; `useProgress` / `useProgressList` hooks; 10 tests). Bangkok dates (`src/lib/dates.ts`, 6 tests). Subject discovery (`defineSubject`, glob registry checked by `SubjectConfigSchema`) and the TOEIC config (yellow highlighter, target 600+, no date, Mon–Sat 60 min, 7 modules). App shell: desktop sidebar with the current subject expanded and `[` collapse (saved), tablet top bar + section tabs + drawer, phone top bar + drawer + bottom tabs (first 4 + More sheet), shortcuts `[` `g h` `g s` `?`. Theme light / dark / follow system, saved in `app/ui` (sidebar toggle + Settings). Routes: Home (subject sheet-cards with countdown), `/settings`, `/kitchen-sink`, `/:subject` overview header, every section → Coming soon, unknown section and unknown path pages, page titles. Ported: Callout, Solution, Compare, Figure, mdxComponents, Widget kit, Slider, ExampleWidget, FloatingPanel (tab memory via the store), PanelParts, exampleTab, ComingSoon, Dis-Sys prose.css (see TEMPLATE-NOTES §13). Root `DESIGN.md` written from the built shell. Checked: 1280 / 900 / 390 px, light + dark, no horizontal scroll, 0 `.katex-error`, deep links on reload, theme + collapse survive reload, no console errors.
- **M0 (2026-12-20)**: `package.json` scripts (`dev`, `build` = validate → typecheck → vite build, `typecheck`, `validate`, `test`, `lint`, `preview`), Vite 8 + React 19.3 + React Router 7 + TS 5.9 strict, MDX + KaTeX 0.16 pipeline with frontmatter export, `katexWoff2Only` kept, Google Sans self-hosted, theme generator ported and extended (Highlighted Sheet tokens, light default, black dark, per-subject colours), storage guard in `validate` and ESLint, `vercel.json` SPA rewrite + asset caching, `.gitattributes` (LF), a placeholder page + 404. Theme helpers have 7 unit tests. Checked at 1280 and 390 px, light and dark, deep link `/toeic/flashcards` loads the app's 404 on a direct load, no console errors.

## Known issues

- `npm install` prints that esbuild's install script is not approved (npm 11 `allowScripts`). Nothing needs it so far: `tsx` and the build work. If a tool ever complains, run `npm install-scripts approve esbuild`.
- 4 low-severity `npm audit` findings in dev dependencies; left alone.
- `.horizon/project.json` and `.horizon/.gitignore` were made by Horizon and are not committed by Claude; only `.horizon/roadmap.md` is.

- TOEIC facts: the ETS overview page has no per-part question counts or score ranges. Find an ETS source (e.g. the Examinee Handbook) before the Format chapter and the Overview table use them (`src/subjects/toeic/NOTES.md`).
- The main JS chunk is ~435 kB (136 kB gzip): React, router, zod and the store. Fine for now; split later if Home feels slow on the phone.
- Headless screenshots: the built-in browser pane is narrow in this window, and the Playwright MCP profile was busy in another session, so M1 screenshots came from headless Chrome driven over CDP (a small script in the session scratchpad, not in the repo).

## Decisions from Phu (2026-12-20, answers to the Understand questions)

| Topic | Decision |
|---|---|
| TOEIC date | no date pressure for now; target 600+, target date optional in config |
| Build order | not driven by a test date; build v1 properly |
| Language | UI in English; content language per subject (Thai or English) |
| Listening | YouTube links for practice (checked before adding); no audio/TTS in v1 |
| Study time | set per subject |
| Offline | not needed (no PWA) |
| Cross-device | export / import progress file is enough until cloud sync |
| Repo / deploy | https://github.com/meephuu/study-hub (remote `origin`) · Phu has Vercel |
| Theme | light (white) default, dark (black) available; each subject may have its own content style |
| Stack | Vite SPA + React Router (design approved 2026-12-20) |
| Look | Highlighted Sheet, less highlighter, each subject its own card; Google Sans is Phu's font |
| Talk | in English |
| Pages per subject (2026-12-21) | each subject has its own set of sections, picked by Phu when the subject is set up (`modules` in its config); Summary is the main part. No Overview → the subject opens on its first section |

## Session log

- 2026-12-20 · Understand: cloned the three repos (read only) into a scratch folder outside the project, read docs, config, all shared components and both subject sites' changes. Wrote the four project files. No app code yet. `git init` done. Phu answered the questions (table above); answers written into `CLAUDE.md`, `docs/VISION.md`, `docs/TEMPLATE-NOTES.md`; remote added; first local commit.
  Note: Phu wrote the folder as `D:\Work-Uni\study-hub\web`; the session's folder is `D:\Work-Uni\hobby\study-hub`, so the project was created at `D:\Work-Uni\hobby\study-hub\web`.
- 2026-12-20 · Design: wrote `docs/DESIGN.md` (10 sections: Vite SPA + React Router, route map, 2-level nav, subject folder + config + glob discovery, zod schemas + `validate`, module specs incl. FSRS, storage interface + localStorage + Supabase plan + export/import, visual tokens + components, Vercel, milestones M0–M8, add-a-subject + TOEIC structure). Ran impeccable: `PRODUCT.md`, four style sketches on a decision page; Phu picked **Highlighted Sheet** with "less highlight, each subject a different card". Built `docs/mockup/index.html` (Home, TOEIC overview, chapter, flashcard review, study plan; 1280 + 390; light + dark), checked in a browser, detector clean apart from one false positive. Root `DESIGN.md` (impeccable's visual record) is deferred to M1, written from the built shell.
- 2026-12-20 · Build M0: Phu approved the design ("build Study Hub following docs/DESIGN.md, one milestone at a time"). Scaffolded the app in `web/` (see What's done). Changes from the design recorded in `docs/DESIGN.md` §11 (store core moves to M1, version pins, the theme boot script, storage guard in validate). Port log started in `docs/TEMPLATE-NOTES.md` §13. Filled Horizon's roadmap with the build milestones so Horizon shows progress.
- 2026-12-20 · Build M1: store core, subject discovery + TOEIC config, app shell (3 layouts), theme, ported content/widget/panel components, kitchen sink, root `DESIGN.md`. Changes recorded in `docs/DESIGN.md` §11 (store additions, Intl dates, discovery moved to M1, Coming soon pages, kitchen-sink route).
- 2026-12-20 · Build M2: content schemas, full `validate` with id stability + content index, store schemas registered, Settings backup / import / reset, TOEIC skeleton and notes. ETS source checked (overview page); per-part counts and score ranges still need an ETS source. Changes recorded in `docs/DESIGN.md` §11.
- 2026-12-21 · Build M3: Summary module (chapter list, chapter page, TOC, find, progress bar, reading position, read tracking). Phu: each subject picks its own pages; Summary is the main part. Changes recorded in `docs/DESIGN.md` §11, ports in `docs/TEMPLATE-NOTES.md` §13.
- 2026-12-21 · M3 follow-up (Phu): chapter menu as a second column next to the main sidebar, sections nested under the open chapter, right TOC column removed; collapse buttons now `‹` / `›`. Temporary `demo` subject (Number Systems, 5 chapters) lives in `src/subjects/demo/` for trying the reader; it is in `.git/info/exclude`, delete it when done. (M5 added two test decks there, `hex-digits` and `powers`, and turned on its Flashcards section.)
- 2026-12-21 · Build M4: Quiz module (overview, set page, retry session, topic stats, attempt history with content hash, chapter embed). Changes recorded in `docs/DESIGN.md` §11, ports in `docs/TEMPLATE-NOTES.md` §13.
- 2026-12-21 · Build M5: Flashcards (FSRS scheduler, queue + limits, review session with keys / swipe / undo / flags, deck list, deck browser). Changes recorded in `docs/DESIGN.md` §11.
- 2026-12-21 · Build M6: roadmap completion + page, plan generator + page, Home and Overview wired to the new stats. Decisions in `docs/DESIGN.md` §11 (M6 rows). The `demo` subject now also has its Plan section on (still uncommitted, excluded).
