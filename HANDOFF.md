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
| M2 | Subject system, schemas, `validate`, export/import, TOEIC skeleton | ⬜ next (subject discovery already done in M1) |
| M3 | Summary module | ⬜ |
| M4 | Quiz module | ⬜ |
| M5 | Flashcards (FSRS) | ⬜ |
| M6 | Roadmap + Plan; Home/Overview wired | ⬜ |
| M7 | Deploy (GitHub `meephuu/study-hub` + Vercel) | ⬜ |
| Docs | `docs/ADD-SUBJECT.md`, `docs/components.md`, `FEATURES.md`, next-session prompt | ⬜ |

Legend: ⬜ not started · 🟨 in progress · ✅ done. The same list is in Horizon (`.horizon/roadmap.md`).

### Subjects

| id | type | target / exam | modules | status |
|---|---|---|---|---|
| `toeic` | skill | TOEIC L&R 600+ (no date for now) | Overview, Summary, Roadmap, Study Plan, Flashcards, Quiz | ⬜ (sample content planned: 1 chapter, ~30-card deck, 10-question set, roadmap, plan; everything else "coming soon") |
| `network` | course | (final done) | Summary, Quiz | Later: migrate from `meephuu/network-summary` |
| `dis-sys` | course | (final done) | Summary, Quiz | Later: migrate from `meephuu/dis-sys-summary` |

## Next step

**M2**: zod content schemas (chapter frontmatter, quiz set, deck, roadmap, plan, links) next to `SubjectConfigSchema` in `src/lib/content/schemas.ts`; full `npm run validate` (schemas, cross-refs, id stability vs `HEAD` + `retired.json`, unknown MDX tags, content index into `src/generated/`); store migrations wired; Settings → export / import (merge / replace with an automatic backup) / reset; TOEIC skeleton (draft chapter, tiny set, tiny deck, roadmap stub). Test: a dummy subject folder appears; broken JSON fails the build.

## What's done

- **M1 (2026-12-20)**: storage layer (`src/lib/store`: `ProgressStore` with records `{v,u,d?}`, append-only logs, 100 ms debounced writes, migrations with backup, last-write-wins merge, export/import, reset; localStorage + memory adapters; `useProgress` / `useProgressList` hooks; 10 tests). Bangkok dates (`src/lib/dates.ts`, 6 tests). Subject discovery (`defineSubject`, glob registry checked by `SubjectConfigSchema`) and the TOEIC config (yellow highlighter, target 600+, no date, Mon–Sat 60 min, 7 modules). App shell: desktop sidebar with the current subject expanded and `[` collapse (saved), tablet top bar + section tabs + drawer, phone top bar + drawer + bottom tabs (first 4 + More sheet), shortcuts `[` `g h` `g s` `?`. Theme light / dark / follow system, saved in `app/ui` (sidebar toggle + Settings). Routes: Home (subject sheet-cards with countdown), `/settings`, `/kitchen-sink`, `/:subject` overview header, every section → Coming soon, unknown section and unknown path pages, page titles. Ported: Callout, Solution, Compare, Figure, mdxComponents, Widget kit, Slider, ExampleWidget, FloatingPanel (tab memory via the store), PanelParts, exampleTab, ComingSoon, Dis-Sys prose.css (see TEMPLATE-NOTES §13). Root `DESIGN.md` written from the built shell. Checked: 1280 / 900 / 390 px, light + dark, no horizontal scroll, 0 `.katex-error`, deep links on reload, theme + collapse survive reload, no console errors.
- **M0 (2026-12-20)**: `package.json` scripts (`dev`, `build` = validate → typecheck → vite build, `typecheck`, `validate`, `test`, `lint`, `preview`), Vite 8 + React 19.3 + React Router 7 + TS 5.9 strict, MDX + KaTeX 0.16 pipeline with frontmatter export, `katexWoff2Only` kept, Google Sans self-hosted, theme generator ported and extended (Highlighted Sheet tokens, light default, black dark, per-subject colours), storage guard in `validate` and ESLint, `vercel.json` SPA rewrite + asset caching, `.gitattributes` (LF), a placeholder page + 404. Theme helpers have 7 unit tests. Checked at 1280 and 390 px, light and dark, deep link `/toeic/flashcards` loads the app's 404 on a direct load, no console errors.

## Known issues

- `npm install` prints that esbuild's install script is not approved (npm 11 `allowScripts`). Nothing needs it so far: `tsx` and the build work. If a tool ever complains, run `npm install-scripts approve esbuild`.
- 4 low-severity `npm audit` findings in dev dependencies; left alone.
- `.horizon/project.json` and `.horizon/.gitignore` were made by Horizon and are not committed by Claude; only `.horizon/roadmap.md` is.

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

## Session log

- 2026-12-20 · Understand: cloned the three repos (read only) into a scratch folder outside the project, read docs, config, all shared components and both subject sites' changes. Wrote the four project files. No app code yet. `git init` done. Phu answered the questions (table above); answers written into `CLAUDE.md`, `docs/VISION.md`, `docs/TEMPLATE-NOTES.md`; remote added; first local commit.
  Note: Phu wrote the folder as `D:\Work-Uni\study-hub\web`; the session's folder is `D:\Work-Uni\hobby\study-hub`, so the project was created at `D:\Work-Uni\hobby\study-hub\web`.
- 2026-12-20 · Design: wrote `docs/DESIGN.md` (10 sections: Vite SPA + React Router, route map, 2-level nav, subject folder + config + glob discovery, zod schemas + `validate`, module specs incl. FSRS, storage interface + localStorage + Supabase plan + export/import, visual tokens + components, Vercel, milestones M0–M8, add-a-subject + TOEIC structure). Ran impeccable: `PRODUCT.md`, four style sketches on a decision page; Phu picked **Highlighted Sheet** with "less highlight, each subject a different card". Built `docs/mockup/index.html` (Home, TOEIC overview, chapter, flashcard review, study plan; 1280 + 390; light + dark), checked in a browser, detector clean apart from one false positive. Root `DESIGN.md` (impeccable's visual record) is deferred to M1, written from the built shell.
- 2026-12-20 · Build M0: Phu approved the design ("build Study Hub following docs/DESIGN.md, one milestone at a time"). Scaffolded the app in `web/` (see What's done). Changes from the design recorded in `docs/DESIGN.md` §11 (store core moves to M1, version pins, the theme boot script, storage guard in validate). Port log started in `docs/TEMPLATE-NOTES.md` §13. Filled Horizon's roadmap with the build milestones so Horizon shows progress.
- 2026-12-20 · Build M1: store core, subject discovery + TOEIC config, app shell (3 layouts), theme, ported content/widget/panel components, kitchen sink, root `DESIGN.md`. Changes recorded in `docs/DESIGN.md` §11 (store additions, Intl dates, discovery moved to M1, Coming soon pages, kitchen-sink route).
