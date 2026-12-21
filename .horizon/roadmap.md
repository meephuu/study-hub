# Roadmap

<!--
Managed by Horizon. Format:
  ## Milestone {#m1 status:active|planned|done start:YYYY-MM-DD due:YYYY-MM-DD}
  - [ ] Task {#t1 priority:high|medium|low due:YYYY-MM-DD tags:a,b}
    Indented plain lines under a task are its description.
    - [ ] Indented checkboxes are subtasks.
Task states: [ ] todo, [/] in progress, [x] done, [-] cancelled.
New milestones and tasks can leave out the {#id}; Horizon adds one.
-->

## M0 · Scaffold {#m1 status:done start:2026-12-20}

- [x] Vite + React 19 + TS + router scaffold {tags:setup}
- [x] Fonts, theme tokens from themes.ts {tags:setup}
- [x] Lint rule against localStorage outside the store {tags:setup}
- [x] Scripts: dev, build, typecheck, validate, test, preview {tags:setup}
- [x] vercel.json + .gitattributes {tags:setup}

## M1 · App shell + ported components {status:done}

- [x] ProgressStore core + localStorage adapter
- [x] AppShell: sidebar, drawer, bottom tabs
- [x] SubjectSidebar with collapse ([ key)
- [x] Theme toggle (light default, black dark)
- [x] Port content components (Callout, Solution, Compare, Figure, Widget)
- [x] Kitchen-sink page
- [x] Root DESIGN.md from the built shell

## M2 · Store + subject system {status:done}

- [x] ProgressStore + localStorage adapter + migrations
- [x] Export / import progress
- [x] defineSubject + auto-discovery
  Done early in M1: the sidebar needs real subject configs.
- [x] zod content schemas
- [x] npm run validate + content index
- [x] TOEIC skeleton

## M3 · Summary module {status:done}

- [x] Chapter list
- [x] Chapter page: header, TOC, search, progress bar
- [x] Reading position + read tracking

## M4 · Quiz module {status:done}

- [x] Set page + overview
- [x] Topic stats + retry wrong
- [x] Attempts history + outdated hash

## M5 · Flashcards {status:done}

- [x] FSRS glue, queue, limits
- [x] Review session: keys + swipe
- [x] Deck list + browser + flags

## M6 · Roadmap + Plan {status:done}

- [x] Roadmap completion + path view
- [x] Plan generator (unit tested)
- [x] Today checklist, slipped, edit, rebuild
- [x] Home + Overview wired to today()/stats()

## M7 · Deploy {status:done}

- [x] GitHub repo + push
- [x] Vercel project linked
- [x] Deep links checked on the live URL
- [ ] Preview deploy keeps its own storage
  Not tried yet: needs a branch push, and pushes wait for Phu's OK.

## TOEIC sample content {status:planned}

- [ ] Format chapter with ETS citations
  Per-part question counts and score ranges are not on the ETS overview page: find an ETS source (Examinee Handbook) first.
- [ ] Deck of ~30 words
- [ ] Quiz set of 10 original questions
- [ ] Roadmap + study plan

## Docs {status:planned}

- [ ] docs/ADD-SUBJECT.md
- [ ] docs/components.md
- [ ] FEATURES.md
- [ ] Next-session prompt in HANDOFF.md
