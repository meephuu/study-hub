# TOEIC L&R – notes for content sessions

Type **skill**, content in **Thai** with English terms (English for test items and cards). Target 600+, no date. Study time 60 min Mon–Sat.
Every fact about the test needs a source in `subject.config.ts → sources`; every practice question and card is **original** and checked twice (CLAUDE.md content rules).

## Phu's level (pretest, 2026-12-21)

12-question pretest in chat: **9/12**. Missed: past simple with *last week* (chose *has opened*), *although* vs *despite*, passive with a routine (*is cleaned*). Got right: word form, agreement, prepositions, *whose*, 2nd conditional, *let* + V1, vocabulary, and both reading questions.
Decision: chapters lean on basics and go deep on clue words and traps; g3, g7 and g10 have a second practice set each; the cheat sheet ends with a "weak spots" table. No score estimate (no fake precision).

## Sources

| id | What | Checked |
|---|---|---|
| `ets-lr` | ETS, *About the TOEIC Listening and Reading Test*, https://www.ets.org/toeic/about/listening-reading.html | 2026-12-21 |
| `ets-handbook` | ETS, *Examinee Handbook: TOEIC Listening & Reading Tests, Paper Delivered* (PDF, © 2025) | 2026-12-21 |
| `cambridge-grammar` | Cambridge Dictionary, *English Grammar Today* | 2026-12-21 (one page opened; see the note in the config) |

### What the handbook states (printed page numbers; pdf page = printed + 6)

- Per-part counts (p.1): Part 1 6, Part 2 25, Part 3 39 (13 × 3), Part 4 30 (10 × 3), Part 5 30, Part 6 16, Part 7 54 = single passages 29 (10 texts, 2–4 questions each) + multiple passages 25 (5 sets × 5 questions, double or triple).
- Scoring (p.5, p.28–29): number correct per section → scaled score 5–495; total 10–990. No penalty for wrong answers (p.6, p.28). Equating; conversion tables are not published (p.5). SEM about 25 (p.30).
- The five Reading abilities on the score report (p.29); test contexts (p.3–4); test-day advice (p.6).
- **Not from ETS**: the per-part timing advice (Part 5 10–12 min, Part 6 8–10, Part 7 53–57) is the site's own and is labeled that way in the chapters.

## Content map

| Kind | Items |
|---|---|
| Chapters (lessons) | `00-format`, `01-study-method`, `g1`–`g11` grammar, `v1-vocabulary`, `r5-incomplete-sentences`, `r6-text-completion`, `r7-reading-comprehension` |
| Chapters (extra) | `cheat-sheet` (no `C`) |
| Quiz sets (28) | `format-check` (8), `diagnostic` (24), one set per grammar chapter + `g3-tenses-2`, `g7-connectors-2`, `g10-passive-2`, `part5-vocab-1/2`, `part5-mixed-1/2/3`, `part6-set-1/2` (2 texts × 4 each), `part7-single-1` (9), `part7-single-2`, `part7-multi-1/2` (2 sets × 5 each), `part5-sample-1` (2, the original sample) |
| Decks (16, 421 cards) | 12 theme decks `vocab-*`, plus `collocations`, `confusing-words`, `business-meanings`, `connectors` |
| Roadmap | 7 stages, matching the course order in chapter 01 |
| Widgets (`widgets/`) | `TenseTimeline` (g3; `only="past,since"` to pick presets), `ClueFinder` (g7 `topic="connector"`, g10 `topic="passive"`, r5 all; topics: tense, connector, passive, agreement, form), `SentenceSplitter` (g2, g4). Sentences use `___` for the blank and `[word]` for a clue (`tokens.ts`); the splitter uses `S:` / `V:` / `{label: words}`. Items are original and live in each component file |

Quiz passages are Markdown: a dollar sign must be written `\\$` in JSON (remark-math runs on quiz text), and single line breaks in e-mail headers end with `\` (hard break).
Decks were written in a compact pipe format and converted with a script (session scratchpad, not kept); edit the JSON directly from now on.

## Status

- Reading content (Parts 5–7) complete and `ready`.
- `part5-sample-1` stays at 2 questions (its ids are in use); the mixed sets replace it as practice.
- Later: Listening chapters (l1–l4) with curated YouTube links (open and check every link first), a timed mock exam, a full original Reading test.

## Listening (planned, 2026-12-21)

Design approved, not built: see `docs/TOEIC-LISTENING.md`. Sections will be renamed Guide → Reading and Listening videos → Listening (labels only). Listening strategy goes in folded blocks on the Listening page, not in chapters. Quiz sets for videos will be `quiz/listening-<link id>.json`. The Study plan section is turned off for now (Phu, 2026-12-21).
