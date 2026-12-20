# HANDOFF – Study Hub

Read this before working in a new session (for Claude and for Phu) · update it at the end of every work chunk.

## Status

| Phase | What | Status |
|---|---|---|
| Understand | read the template + Network + Dis-Sys, write `CLAUDE.md`, `docs/VISION.md`, `docs/TEMPLATE-NOTES.md`, this file | ✅ |
| Design | stack, routing, folder layout, subject config, module API, content schemas, storage layer, SRS algorithm, build order | ⬜ |
| Build | app shell + modules + TOEIC content, deploy on Vercel | ⬜ |

Legend: ⬜ not started · 🟨 in progress · ✅ done

### Subjects

| id | type | target / exam | modules | status |
|---|---|---|---|---|
| `toeic` | skill | TOEIC L&R 600+ (no date for now) | Overview, Summary, Roadmap, Study Plan, Flashcards, Quiz | ⬜ |
| `network` | course | (final done) | Summary, Quiz | Later: migrate from `meephuu/network-summary` |
| `dis-sys` | course | (final done) | Summary, Quiz | Later: migrate from `meephuu/dis-sys-summary` |

## Next step

**Design session**: write `docs/DESIGN.md` covering
- stack: Vite SPA vs Next.js (both allowed), routing on Vercel, MDX + KaTeX pipeline
- folder layout (`subjects/<id>/…`), subject config type (type, language, target/exam date, study time, modules, style)
- module contract: how a module gets its data and its storage namespace
- content schemas (chapters, question sets, decks, roadmap, plan, external links) and the validate step
- storage interface + localStorage adapter + export/import file
- SRS algorithm for Flashcards
- theme: light default + black dark mode + per-subject style
- build order for v1

Then fill in the **Commands** section of `CLAUDE.md`, and update the status table above.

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
| Stack | Next.js allowed |

## Session log

- 2026-12-20 · Understand: cloned the three repos (read only) into a scratch folder outside the project, read docs, config, all shared components and both subject sites' changes. Wrote the four project files. No app code yet. `git init` done. Phu answered the questions (table above); answers written into `CLAUDE.md`, `docs/VISION.md`, `docs/TEMPLATE-NOTES.md`; remote added; first local commit.
  Note: Phu wrote the folder as `D:\Work-Uni\study-hub\web`; the session's folder is `D:\Work-Uni\hobby\study-hub`, so the project was created at `D:\Work-Uni\hobby\study-hub\web`.
