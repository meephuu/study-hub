# HANDOFF – Study Hub

Read this before working in a new session (for Claude and for Phu) · update it at the end of every work chunk.

## Status

| Phase | What | Status |
|---|---|---|
| Understand | read the template + Network + Dis-Sys, write `CLAUDE.md`, `docs/VISION.md`, `docs/TEMPLATE-NOTES.md`, this file | ✅ |
| Design | `docs/DESIGN.md` + `docs/mockup/index.html` written; look chosen (Highlighted Sheet) | 🟨 waiting for Phu's approval |
| Build | app shell + modules + TOEIC content, deploy on Vercel | ⬜ |

Legend: ⬜ not started · 🟨 in progress · ✅ done

### Subjects

| id | type | target / exam | modules | status |
|---|---|---|---|---|
| `toeic` | skill | TOEIC L&R 600+ (no date for now) | Overview, Summary, Roadmap, Study Plan, Flashcards, Quiz | ⬜ |
| `network` | course | (final done) | Summary, Quiz | Later: migrate from `meephuu/network-summary` |
| `dis-sys` | course | (final done) | Summary, Quiz | Later: migrate from `meephuu/dis-sys-summary` |

## Next step

**Phu reviews the design**: `docs/DESIGN.md` (ends with a table of decisions I wasn't sure about) and `docs/mockup/index.html` (open in a browser; screen / width / theme switches at the top; best served from a local server, e.g. `python -m http.server` in `docs/mockup`).
- If approved: start **M0** (scaffold) from the build plan in `docs/DESIGN.md` §9; mark Design ✅.
- If changes: edit the doc/mockup first, nothing is built until approval.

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
| Stack | Next.js allowed (design chose Vite SPA, pending approval) |
| Look | Highlighted Sheet, less highlighter, each subject its own card; Google Sans is Phu's font |
| Talk | in English |

## Session log

- 2026-12-20 · Understand: cloned the three repos (read only) into a scratch folder outside the project, read docs, config, all shared components and both subject sites' changes. Wrote the four project files. No app code yet. `git init` done. Phu answered the questions (table above); answers written into `CLAUDE.md`, `docs/VISION.md`, `docs/TEMPLATE-NOTES.md`; remote added; first local commit.
  Note: Phu wrote the folder as `D:\Work-Uni\study-hub\web`; the session's folder is `D:\Work-Uni\hobby\study-hub`, so the project was created at `D:\Work-Uni\hobby\study-hub\web`.
- 2026-12-20 · Design: wrote `docs/DESIGN.md` (10 sections: Vite SPA + React Router, route map, 2-level nav, subject folder + config + glob discovery, zod schemas + `validate`, module specs incl. FSRS, storage interface + localStorage + Supabase plan + export/import, visual tokens + components, Vercel, milestones M0–M8, add-a-subject + TOEIC structure). Ran impeccable: `PRODUCT.md`, four style sketches on a decision page; Phu picked **Highlighted Sheet** with "less highlight, each subject a different card". Built `docs/mockup/index.html` (Home, TOEIC overview, chapter, flashcard review, study plan; 1280 + 390; light + dark), checked in a browser, detector clean apart from one false positive. Root `DESIGN.md` (impeccable's visual record) is deferred to M1, written from the built shell.
