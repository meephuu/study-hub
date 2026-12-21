# TOEIC Listening: spec

Status: **approved design, not built** (Phu, 2026-12-21). A new session can build it from this file.
Tasks are in Horizon (`.horizon/roadmap.md` → "TOEIC · Listening"). Read `CLAUDE.md` and `HANDOFF.md` first.

## 1. What Phu asked for

- Rename the TOEIC sections: **Guide → Reading**, **Listening videos → Listening**.
- **Listening** = one page where Phu finds checked YouTube videos and external sites to practise with, **plus quizzes**.
- Phu's answers (2026-12-21):

| Question | Answer |
|---|---|
| Quiz types | **Answer sheet for practice-test videos** and **original questions on ordinary videos**. Not: text-only trap drills, not browser TTS (the v1 "no TTS" rule stays) |
| Player | **Inside the site** (embedded), not "open on YouTube" |
| Listening guide | **No separate chapters.** The current Guide becomes "Reading"; the Listening page itself holds the Listening strategy |
| How many | **About 20** videos and sites to start, each opened and checked |
| Roadmap stage | Proposed (a Listening stage that ticks from videos + quizzes); Phu didn't answer this one. Build it, but mention it in the session summary so Phu can say no |

## 2. Sections and routes

- `subject.config.ts` (TOEIC): `{ module: 'summary', label: 'Reading' }` and `{ module: 'links', label: 'Listening' }`. **Module ids and URLs stay** (`/toeic/summary`, `/toeic/links`); only labels change. Ids are forever.
- The Reading tab keeps all 18 chapters, including the general ones (format, study method, vocabulary, cheat sheet). The `summary.lessonsHeading` (`'Guide'`) in the config can become `'Reading'` as well.
- Chapter 01 (study method) has a table of the site's pages: update its rows (Guide → Reading, add Listening).
- New route: **`/:subject/links/:id`** = video page, added inside the Links module with nested `<Routes>` (as `FlashcardsPage.tsx` does for `review` and `:deck`). The list stays at `/:subject/links`.

## 3. Listening page (`/toeic/links`)

```
TOEIC
Listening                                   4 of 22 done · 95 min this week · quiz avg 72%

┌ Next up ───────────────────────────────────────────────────────────┐
│ [thumb]  Part 2: question–response drill 1                [Start →] │
│          12 min · 10-question answer sheet                          │
└─────────────────────────────────────────────────────────────────────┘
(All) (Part 1 Photos) (Part 2 Q&R) (Part 3 Conversations) (Part 4 Talks) (Full tests) (Ear training) (Has quiz)

Part 2 · Question–response                                    2 of 5 done
▸ How Part 2 works            ← folded strategy block (Thai + English terms)
┌──────────┐ ┌──────────┐ ┌──────────┐
│ thumb 12:04│ │ thumb 9:30 │ │ ets.org ↗  │
│ Q&R drill 1│ │ Indirect…  │ │ ETS sample │
│ Quiz 8/10 ✓│ │ Quiz · 6 Q │ │ Official   │
└──────────┘ └──────────┘ └──────────┘
```

- **Header**: done count (a video is done when opened in the player and its quiz checked, or "Mark done"; an external site when opened or marked), minutes this week (sum of `minutes` of items done this week), quiz average (current score of the linked sets).
- **Next up**: the first item in file order that is not done.
- **Filter chips**: one per section + one per tag present + "Has quiz". Generic: built from the data, no TOEIC words in module code.
- **Sections** (from `links.json`): title, "n of m done", and an optional folded **strategy block** (Markdown, see §6).
- **Cards**: the existing `LinkCard` look, extended: YouTube thumbnail, length, channel, a quiz badge ("Quiz · 6 Q", then "Quiz 8/10"), Done mark. A YouTube card opens the **video page**; an external site opens a new tab (as today) and gets a "Mark done" button.
- The existing Links page features (dates, screenshots, colour tab) stay for Y3T1 Final; new parts only show when the data has them.

## 4. Video page (`/toeic/links/:id`)

```
← Listening · Part 2
Q&R drill 1
┌───────────────────────────┐ ┌ Answer sheet · 10 Q ─────┐
│                           │ │ 1  (A) (B●) (C)          │
│        video (16:9)       │ │ 2  (A) (B) (C●)          │
│                           │ │ 3  (A) (B) (C)           │
└───────────────────────────┘ │ …                        │
[-5 s] [0.75×] [1×] [1.25×] [Loop A–B]  │ [Check answers]          │
Question 3 starts at 2:41 (tap to jump) └──────────────────────────┘
```

- Two columns on desktop (video ~58 %, quiz panel beside it, sticky video); stacked on phones (video on top, sticky while scrolling the quiz).
- **`VideoPlayer`** (new shared component, `src/components/media/`): YouTube IFrame Player API on `youtube-nocookie.com`, loaded on demand. Controls: −5 s, speed 0.75 / 1 / 1.25, A–B loop (set A, set B, clear), `seek(seconds)` exposed for timestamp links. Keyboard: Space play/pause, ← −5 s, L loop. No autoplay. Respect reduced motion. If the embed fails (blocked, removed video), show "Open on YouTube ↗".
- **Quiz panel** = the quiz set named by the link (`quiz`), rendered with the existing quiz code and progress (answers saved as normal quiz answers, so retry, topic stats and roadmap work unchanged).
  - Question with `media.start` → a "▶ 2:41" button that seeks the player.
  - After answering: explanation, trap type (as a tag), and the replay button.
- **Done**: when the quiz has been checked (all questions answered), or "Mark done" for videos without a quiz. Saved through the store (`linkStats.ts` already records "opened"; add `done`).

## 5. Quiz types

### 5.1 Answer sheet (practice-test videos)

For videos that **ask TOEIC-style questions themselves and show the answer key** in the video (on screen or read out). Phu marks A–D while watching; the site checks.

- A normal quiz set with `kind: 'answer-sheet'` (new optional field). Each question: `prompt` = "Question 7" (the video holds the real question), `choices` = `["A","B","C"]` (Part 2) or `["A","B","C","D"]`, `answer`, `media.start` = when the question starts, `explanation` = a short reason **in our own words** from the captions (never the video's full script), `tags` = trap type when clear.
- **`AnswerSheet`** (new component): compact A–D grid instead of full question cards, "Check answers" at the end, then the explanations and replay buttons per row.
- Only videos whose answer key Claude can see (on screen or in captions). If the key is missing or unclear, list the video without a quiz.

### 5.2 Original questions (ordinary videos)

For ordinary English videos (business conversations, announcements, talks) that have **captions**.

- Claude opens the video, reads the captions (YouTube "Show transcript" in the built-in browser) and writes **original** TOEIC-style questions (Part 3/4 style: gist, detail, inference, "what will the speaker do next", speaker's intention). 3–6 per video.
- Rules from `CLAUDE.md`: one clearly correct answer, explain why each wrong choice is wrong, check twice against the captions, `media.start` at the moment the answer is heard. Explanations in Thai with English terms.
- No captions → no quiz (Claude can't hear audio).

## 6. Strategy blocks (instead of Listening chapters)

Each Part section starts with a folded block, Thai with English terms, short (secondary topic: complete but very short):

| Part | Content |
|---|---|
| 1 Photographs | what you see/hear (6 questions, 4 statements, nothing printed), describe what is **visible**, people vs objects, passive progressive *is being + V3* vs *has been + V3*, similar-sound traps |
| 2 Question–response | 25 questions, 3 responses; listen for the first word (Who/When/Where/Why/How), indirect answers ("I'll check", "Ask Ms. Lee"), repeated-sound and wrong-WH traps, yes/no questions without yes/no |
| 3 Conversations | 39 questions in groups of 3; read the 3 questions before the audio, answers come in order, paraphrase, graphics questions, "what does the man mean when he says …" |
| 4 Talks | 30 questions in groups of 3; announcements, voicemails, tours, ads; purpose in the first lines, details, "what will listeners do next" |

- Counts and format from **ETS** only (`ets-lr` / `ets-handbook` sources already in the config; re-check the handbook pages and cite them). Strategy tips are general advice, not claims needing numbers. No invented statistics.
- Data: `links.json` gets an optional `sections` list (§7) whose `intro` is Markdown rendered with the existing Markdown pipeline (same as quiz text).

## 7. Data changes (generic, all optional)

`LinksSchema` (`src/lib/content/schemas.ts`):

```jsonc
{
  "sections": [
    { "id": "part2", "title": "Part 2 · Question–response", "intro": "**Markdown** strategy block", "tags": ["part2"] }
  ],
  "links": [
    {
      "id": "part2-drill-1",            // forever
      "title": "Question–response drill 1",
      "url": "https://www.youtube.com/watch?v=…",
      "kind": "youtube",
      "section": "part2",               // today a free string; becomes a section id when `sections` exists
      "tags": ["part2", "full-test"],   // new: for chips
      "youtube": { "id": "…", "start": 0 }, // new: enables the in-site player and the video page
      "quiz": "listening-part2-drill-1", // new: quiz set id shown beside the video
      "minutes": 12,
      "channel": "…",
      "checkedAt": "2026-12-2x"
    }
  ]
}
```

- `validate`: `quiz` must name an existing set; `youtube.id` must match the URL; `section` must name a `sections` id when `sections` exists; every link still needs `checkedAt`.
- `QuizSetSchema`: optional `kind: 'questions' | 'answer-sheet'` (default questions) and optional set-level `media` (`{ youtube, start }`) so a set opened on its own (`/toeic/quiz/<set>`) can show the same player.
- `QuestionSchema.media` already exists (`audio?`, `youtube?`, `start?`) and is not rendered yet: use `start` for the replay button.
- Quiz set ids: `listening-<link id>`; put them in `src/subjects/toeic/quiz/` with `toeicPart` 1–4 and `topic` "Listening · Part n".

## 8. Content rules for the ~20 items

- **Mix**: 4–5 per Part (1–4), 2–3 full listening tests (answer sheet), 2–3 ear-training / business-English videos (original questions), plus the official **ETS sample questions** page.
- **Legit only**: official channels (ETS / regional ETS partners) and well-known teaching channels. **Never** re-uploads of real ETS tests or prep-book audio (likely pirated). When unsure, skip it.
- **Check each one** (CLAUDE.md): open it, confirm it plays (embedding allowed), the length, the channel, and that the content matches the title and the Part. Set `checkedAt`.
- At least half the videos should have a quiz.
- No copying: don't paste transcripts or the video's questions; answer-sheet prompts stay "Question n".

## 9. Roadmap

- Add **stage 8 "Listening"** to `roadmap.json` (after stage 7, or between 6 and 7: decide when building and say so). One topic per Part + one "full test" topic. Topic links: `{ "link": "<id>" }` (opened) and `{ "quiz": "listening-…", "minScore": 0.8 }`. Hours from the item lengths ×2 (watch + review), rounded to 0.5 h.
- New stage/topic ids only (ids are forever). Update `NOTES.md`.

## 10. Build order and done criteria

1. **Rename** sections (config labels, `lessonsHeading`, chapter 01 table). Done: menu shows Reading / Listening on desktop, tablet tabs and phone bottom bar.
2. **Schemas + validate** (§7) with tests for the new checks.
3. **`VideoPlayer`** + **video page** route + done tracking. Done: plays, speed, −5 s, A–B loop, seek from a question, fallback link; 390 px no horizontal scroll.
4. **`AnswerSheet`** + quiz panel on the video page + `media.start` replay buttons.
5. **Listening page** upgrades: sections with folded intros, chips, Next up, header stats, YouTube cards, Mark done. Y3T1 Final's links page must look the same as before.
6. **Content**: find + check ~20 items, write the answer sheets and original quizzes, strategy blocks with ETS citations.
7. **Roadmap stage 8**.
8. **Collection**: `VideoPlayer` and `AnswerSheet` demos, the Listening page and video page in "Page templates" (`npm run shots`), the links snippet updated.
9. **Check**: `npm run build`, `npm test`, `npm run lint`; browser at 1280 and 390, light + dark; play a video, answer a sheet, jump to a timestamp, filter chips, Mark done, roadmap ticks. Update `HANDOFF.md`, `docs/DESIGN.md` §11 (decisions), Horizon. Commit locally; push only with Phu's OK.

## 11. Not in scope

Browser TTS or audio files, text-only trap drills, timed full mock exam (separate milestone "TOEIC · Practice tests"), Listening chapters in the Reading tab.
