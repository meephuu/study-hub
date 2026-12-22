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

## TOEIC sample content {status:done}

- [x] Format chapter with ETS citations
  Per-part question counts and score ranges are not on the ETS overview page: find an ETS source (Examinee Handbook) first.
  Found: ETS Examinee Handbook (paper-delivered, 2025) p.1 counts, p.5 and p.28–30 scoring, p.6 test-day advice.
- [x] Deck of ~30 words
  vocab-office grew to 30 cards (the 3 original ids kept).
- [x] Quiz set of 10 original questions
  Done by the chapter sets; part5-sample-1 stays at 2 questions (ids in use).
- [x] Roadmap + study plan

## TOEIC · Getting started {status:done}

Phu: never tested, target 600+, no date, 60 min Mon–Sat. Content in Thai with English terms; Listening comes later.

- [x] Study method chapter (how to use the site, daily routine) {tags:guide}
- [x] Diagnostic Part 5 set (baseline, 24 questions) {tags:quiz}
- [x] Subject config: handbook source, sample flag off {tags:config}
- [x] NOTES.md: handbook facts and content map {tags:docs}

## TOEIC · Grammar for Part 5–6 {status:done}

One chapter per topic, Thai explanations, worked examples, traps, and a 12-question set at the end.

- [x] g1 Parts of speech and word forms {tags:grammar}
- [x] g2 Sentence structure and finite verbs {tags:grammar}
- [x] g3 Tenses and modals {tags:grammar}
- [x] g4 Subject–verb agreement {tags:grammar}
- [x] g5 Pronouns and quantifiers {tags:grammar}
- [x] g6 Prepositions {tags:grammar}
- [x] g7 Conjunctions and transitions {tags:grammar}
- [x] Extra practice sets for weak spots: g3 tenses 2, g7 connectors 2, g10 passive 2 {tags:quiz}
  From the chat pretest (9/12): missed past simple vs present perfect, despite vs although, passive.
- [x] g8 Relative clauses {tags:grammar}
- [x] g9 Gerunds, infinitives and participles {tags:grammar}
- [x] g10 Passive voice and causatives {tags:grammar}
- [x] g11 Comparisons and conditionals {tags:grammar}

## TOEIC · Vocabulary {status:done}

Decks follow the contexts in the ETS handbook (p.3–4). Every card: meaning, Thai, part of speech, IPA, example + Thai.

- [x] Vocabulary chapter (word families, collocations, confusing words) {tags:vocab}
- [x] Theme decks: office, personnel, finance, purchasing, marketing, travel, dining and events, manufacturing, technology, property, health, business {tags:vocab}
- [x] Skill decks: word families, collocations, confusing words, transitions {tags:vocab}
  Built as collocations, confusing-words, business-meanings and connectors; word families live in each card's notes.
- [x] Part 5 vocabulary quiz sets {tags:quiz}

## TOEIC · Reading parts 5–7 {status:done}

- [x] r5 Part 5 strategy chapter {tags:reading}
- [x] Part 5 mixed sets {tags:quiz}
- [x] r6 Part 6 strategy chapter {tags:reading}
- [x] Part 6 text sets (passages, sentence insertion) {tags:quiz}
- [x] r7 Part 7 strategy chapter {tags:reading}
- [x] Part 7 single-passage sets {tags:quiz}
- [x] Part 7 multiple-passage sets {tags:quiz}

## TOEIC · Review and roadmap {status:done}

- [x] Cheat sheet (extra chapter) {tags:guide}
- [x] Roadmap: stages from format to Part 7, linked to chapters, sets and decks {tags:roadmap}
- [x] Validate, build, check pages at 1280 and 390 {tags:check}
- [x] HANDOFF + commit locally {tags:docs}

## TOEIC · Widgets {status:done}

- [x] Tense timeline widget (g3) {tags:widget}
- [x] Clue finder widget (g7, g10, r5) {tags:widget}
- [x] Sentence splitter widget (g2, g4) {tags:widget}
- [x] Subject widgets part on /collection {tags:widget}
- [ ] Paraphrase matcher widget for Part 7 (idea, not asked for yet) {tags:widget}

## TOEIC · Listening {status:active}

Design approved by Phu 2026-12-21; built 2026-12-21 (local, not pushed). Full spec: docs/TOEIC-LISTENING.md (read it first). Videos play inside the site; two quiz types (answer sheet for practice-test videos, original questions from captions); strategy lives on the Listening page, no Listening chapters; ~20 checked items; no TTS.

- [-] l1–l4 Listening chapters (replaced: strategy blocks on the Listening page) {tags:listening}
- [x] Rename sections: Guide → Reading, Listening videos → Listening {tags:listening}
  Labels only; module ids and URLs stay. Also lessonsHeading and chapter 01's page table.
- [x] Links + quiz schemas: sections, tags, youtube, quiz, quiz kind, set media {tags:listening,schema}
  - [x] validate checks (quiz exists, youtube id matches url, section ids) + tests
- [x] VideoPlayer component (embedded, −5 s, speed, A–B loop, seek) {tags:listening,component}
- [x] Video page /:subject/links/:id with the quiz beside the video {tags:listening}
  - [x] Done tracking (quiz checked or Mark done)
  - [x] Replay buttons from question media.start
- [x] AnswerSheet component for practice-test videos {tags:listening,component}
- [x] Listening page: sections with folded strategy, chips, Next up, stats, YouTube cards {tags:listening}
  Y3T1 Final's links page must stay as it is.
- [x] Content: ~20 checked videos and sites (legit channels only) {tags:listening,content}
  - [x] Answer sheets for practice-test videos
  - [x] Original questions from captions (3–6 per video)
  - [x] Strategy blocks for Parts 1–4 with ETS citations
- [x] Listening roadmap stage (Phu didn't answer; build and mention it) {tags:listening,roadmap}
- [x] Collection entries + page shots for the new pieces {tags:listening}
- [x] Check 1280/390, light/dark; HANDOFF, DESIGN §11, commit locally {tags:listening}
- [x] Answer sheets for the two full listening tests (Weup Test 01, English Plaza #60) {tags:listening,content}
  100 rows each; keys are at the end of each video; needs each question's start time from the captions.

## Cloud save (passcode) {status:active}

Progress saved online (one private file in Supabase behind a passcode; moved off Vercel Blob 2026-12-22) and merged across laptop and phone; docs/DESIGN.md §6.3. Replaces the Supabase login plan for now (kept as §6.3b).

- [x] /api/progress function: passcode check, rate limit, size limit, server-side merge with compare-and-swap {tags:sync}
- [x] Dev stand-in for npm run dev (in-memory) {tags:sync}
- [x] Client sync: Save / Load, automatic save after changes and on open {tags:sync}
- [x] Settings → Cloud save box (passcode, status, errors) {tags:sync}
- [x] Shared lockout for a 6-digit passcode (10 wrong an hour → 1 h lock) {tags:sync}
- [x] Unit tests: two devices merging, wrong passcode, offline, not configured, race {tags:sync}
- [x] Phu: connect a Vercel Blob store and set SYNC_PASSCODE in Vercel {tags:sync}
- [x] Move storage from Vercel Blob to a Supabase table; cap retries; scrolling no longer triggers saves {tags:sync}
- [x] Phu: create the Supabase project, run supabase/cloud-save.sql, add SUPABASE_URL and SUPABASE_SECRET_KEY in Vercel {tags:sync}
- [ ] Push, then test on the live site: laptop + phone merging {tags:sync}

## TOEIC · Practice tests (later) {status:planned}

- [ ] Timed mock exam module (75-min Reading timer, per-part results) {tags:feature}
- [ ] Full original Reading practice test (100 questions) {tags:quiz}

## ML · Basics before next semester {status:active start:2026-12-22}

Page plan and Phu's level: src/subjects/ml/NOTES.md. Thai content with English terms.

- [x] Subject config, roadmap, links, lesson 0 with quiz and deck {tags:ml}
- [x] Phu: OK the page list {tags:ml}
- [x] Math refresh and NumPy/pandas lessons (m1–m3, p1) {tags:ml}
- [x] Core ML lessons (c1–c6) with widgets {tags:ml,widget}
- [x] Neural network lessons (n1–n3) {tags:ml,widget}
- [x] Data and text warm-ups (d1, t1) {tags:ml}
- [x] Reference pages: formulas, code, playground, course map {tags:ml}
- [ ] Phu: semester start date and the three syllabuses, then check the course map {tags:ml}

## Docs {status:planned}

- [ ] docs/ADD-SUBJECT.md
- [ ] docs/components.md
- [ ] FEATURES.md
- [ ] Next-session prompt in HANDOFF.md
