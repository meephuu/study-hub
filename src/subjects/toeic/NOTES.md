# TOEIC L&R – notes for content sessions

Type **skill**, content in **Thai** (English for test items and cards). Target 600+, no date for now.
Every fact about the test needs a source in `subject.config.ts → sources`; every practice question and card is **original** and checked twice (CLAUDE.md content rules).

## Sources

| id | What | Checked |
|---|---|---|
| `ets-lr` | ETS, *About the TOEIC Listening and Reading Test*, https://www.ets.org/toeic/about/listening-reading.html | 2026-12-20 |

### What `ets-lr` states (checked 2026-12-20)

- Multiple-choice; two timed sections of 100 questions each (200 total).
- Listening: 45 minutes, 100 items, Parts 1–4: Photographs, Question-Response, Conversations, Talks.
- Reading: 75 minutes, 100 items, Parts 5–7: Incomplete Sentences, Text Completion, Reading Comprehension.
- About 2.5 hours in total, including about 30 minutes of biographical questions.

### Not on that page – find an ETS source before using

- Number of questions per part (the DESIGN.md table: 6 / 25 / 39 / 30 / 30 / 16 / 54).
- Score ranges (5–495 per section, 10–990 total). The ETS scores page (https://www.ets.org/toeic/resources/scores.html) gives no numbers.
- Try the ETS *TOEIC Listening and Reading Examinee Handbook* (PDF) or the ETS sample-test pages, and add it as a second source.

## Content map

See `docs/DESIGN.md` §10 "How TOEIC fits". Ids planned there are forever once committed.

## Status

- `chapters/00-format.mdx` – draft (verified facts only)
- `quiz/part5-sample-1.json` – 2 questions (sample set grows to 10 in M4)
- `decks/vocab-office.json` – 3 cards (sample deck grows to ~30 in M5)
- `roadmap.json` – stub: stage 1 only
