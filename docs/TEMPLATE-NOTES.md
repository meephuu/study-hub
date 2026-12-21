# Template notes

What `exam-summary-template` (and the two sites built from it) contains, and what happens to each piece in Study Hub.
Read from: [`meephuu/exam-summary-template`](https://github.com/meephuu/exam-summary-template) (commit `e644f7d`), [`meephuu/network-summary`](https://github.com/meephuu/network-summary) (`3c894aa`), [`meephuu/dis-sys-summary`](https://github.com/meephuu/dis-sys-summary) (`06764b5`). Read only; nothing there was changed.

**Verdicts:** **Keep** = port as-is (rename/move is fine) · **Adapt** = keep the idea and most code, change the API or scope · **Drop** = don't bring it into the hub.

## 1. The big shifts (single-course site → multi-subject hub)

| Template | Study Hub | Why |
|---|---|---|
| One site per course, forked from the template | One app; subjects are folders of data | fixes and features land once, for every subject |
| `src/site.config.ts` = the whole site | **App config** (hub name, theme) + **subject config** per subject (type, target/exam date, modules on, menu, accent, panel) | the old file mixed app-level and course-level settings |
| `CHAPTERS` array = the menu | Subject config lists **sections** (modules) and the Summary module owns its chapter list | the menu now has two levels: subjects, then sections |
| `vite-plugin-singlefile`, everything inlined, `base: './'` | Normal multi-file build with code splitting, deployed on Vercel | one file holding every subject, font and image would be huge; offline-from-disk is no longer the use case |
| Hash routing `#/chapter-id` | Real paths, e.g. `/toeic/flashcards`, `/network/summary/data-plane` | was only needed to open `index.html` from disk; real URLs are shareable and need a SPA rewrite on Vercel |
| `storagePrefix` per site + direct `localStorage` calls in 4 files (AppShell, FloatingPanel, Quiz, readingPosition) | **Storage layer** with per-subject, per-module namespaces; one localStorage adapter | backend later without touching feature code |
| Quiz reads one global `questions.json` | Quiz module gets its sets from the subject | many subjects, many sets |
| GitHub Pages via Actions | Vercel | owner's choice |
| VM workflow (`--no-bin-links`, bundle-push) | Claude runs on the Windows machine; plain npm and git | different tooling |
| Thai UI strings everywhere ("เร็วๆ นี้", "ลองเล่น", "ดูเฉลย", quiz filters…) | English UI | Phu's choice; content language is per subject |

## 2. Build and tooling

| Item | Verdict | Notes |
|---|---|---|
| React 19 + TypeScript | Keep | same skills, same components |
| Vite 8 | Adapt | Phu allows Next.js; Design step picks Vite SPA vs Next.js. Either way the MDX/KaTeX pipeline must carry over |
| MDX (`@mdx-js/rollup`) + `remark-gfm` + `remark-math` + `rehype-katex` + `rehype-slug` | Keep | chapters, math and heading ids work the same |
| `katex` pinned to 0.16.x | Keep | mismatch with `rehype-katex` breaks sub/superscripts |
| `katexWoff2Only` Vite plugin | Keep | still cuts font weight, harmless in a multi-file build |
| `vite-plugin-singlefile`, `assetsInlineLimit: 100MB`, `base: './'` | Drop | see §1 |
| npm scripts calling `node node_modules/vite/bin/vite.js` | Drop | workaround for a Linux VM install without `.bin`; not needed on Windows |
| `.github/workflows/deploy.yml` (Pages) | Drop | Vercel builds on push; a CI workflow for typecheck + content validation may come back |
| `@fontsource/google-sans` (Latin/Greek/Thai subsets, self-hosted) | Keep | Phu's chosen font; Thai coverage |
| `@fontsource/instrument-serif` display font (Network only) | Adapt | could be a per-subject display font option; not needed for TOEIC |
| `scripts/make_quiz.py` (Dis-Sys) | Adapt | generator idea is good (deterministic answer shuffling, `[[cN]]` choice refs); move to a TS/JS script so content tooling needs one runtime, output checked by the same schema |

## 3. Config and registry

| Item | Verdict | Notes |
|---|---|---|
| `site.title / course / footer` | Adapt | split: hub name (app config) vs subject name, code, footer (subject config) |
| `site.brand` / `brandSub` (big gradient word) | Adapt | becomes per-subject brand in the subject header; hub keeps a plain name. Rule stays: **no icon next to the name** |
| `lessonsHeading` / `extrasHeading` | Adapt | per-subject menu group labels inside Summary |
| `storagePrefix` | Drop | replaced by storage namespaces |
| `theme` (`accent`, `base`, `mode`, `overrides`) | Adapt | app theme (light default, dark = black, user toggle) + a per-subject style (accent/palette, overrides, display font, prose tweaks) |
| `CHAPTERS[]` fields `id, no, group, title, subtitle, source, blurb, accent, Content` | Keep (inside Summary) | the shape works; `source` grows into a structured `sources` list for skill subjects; `Content` stays a lazy import |
| `floatingPanel` | Adapt | per-subject (and maybe per-module) config |
| `chapters/registry.ts` (`chapterLabel`, `findChapter`, `firstReady`) | Adapt | helpers move into the Summary module and take a subject; Dis-Sys fix (non-number `no` → subtitle label) included |

## 4. Layout components (`components/layout/`)

| Component | Verdict | Notes |
|---|---|---|
| `AppShell` (sidebar + mobile top bar + drawer, collapse with `[`, auto-hide scrollbars, mounts search and panel) | Adapt | becomes two levels: global subject sidebar and per-subject section menu; collapse state via the storage layer; Network's custom brand block shows why the brand area must be a slot |
| `ChapterMenu` (lessons + extras, "เร็วๆ นี้" for chapters without content, per-chapter accent badge) | Adapt | becomes the Summary module's chapter list; the generic menu pattern is reused for subject sections |
| `TableOfContents` (from `h2`, active heading) | Keep | Summary pages |
| `ChapterHeader` (big number, glow, "Chapter N", title, source line, `CalloutLegend`) | Keep | Summary pages; source line reads structured sources |
| `ReadingPosition` (+ `lib/readingPosition.ts`: block index + offset, last chapter, toast with "back to top") | Adapt | logic kept; storage goes through the layer, "last chapter" becomes "last page per subject" |
| `ReadingProgress` (top bar %) | Keep | |
| `PageSearch` (Ctrl+F / `/`, CSS Custom Highlight API, searches inside closed `<details>`, keeps the term across pages) | Keep | one of the best features; scope = main content of the current page |
| `ComingSoon` | Keep | generic "not written yet" for any module page |

## 5. Content components (`components/content/`)

| Component | Verdict | Notes |
|---|---|---|
| `Callout` + `Def` / `Example` / `Warn` / `Tip`, `CALLOUT_LABEL`, `CalloutLegend` | Keep | core of the writing style; default labels become English (UI is English); `title` still lets Thai content name a box in Thai |
| `Solution` (`<details>` "ดูวิธีทำ") | Keep | also used by PageSearch; default label becomes English ("Show solution") |
| `Compare` / `CompareItem` | Keep | |
| `Figure` (jpg from `assets/slides/`, white card, caption, `width`) | Adapt | images per subject folder; allow png/webp; keep the "missing picture" message; Dis-Sys fix (width never overflows on phones) included |
| `mdxComponents.ts` (one global registry) | Adapt | shared components + each subject's own widgets merged per subject, so subject widgets don't load everywhere |

## 6. Interactive (`components/interactive/`)

| Item | Verdict | Notes |
|---|---|---|
| `Widget` frame ("ลองเล่น" tag, accent gradient), `Controls`, `ButtonRow`, `Readout`, `PlotCanvas` | Keep | base kit for every widget |
| `Slider` | Keep | |
| `ExampleWidget` (copy-me starter) | Keep | as documentation/example, not shown in any subject |
| `NormalArea`, `CLTSimulator` (+ `lib/populations.ts`) | Drop from shared | statistics (CEM II) widgets; move into a stats subject if one is ever added |
| Network `components/net/*` (25 widgets) and Dis-Sys `interactive/ds/*` (16 widgets) | Later | migrate into their subjects' `widgets/` folders when those sites move in; nothing to do in v1 |

## 7. Floating panel (`components/panel/`)

| Item | Verdict | Notes |
|---|---|---|
| `FloatingPanel` (bottom-right button, tabs, remembers last tab) | Keep | tab memory through the storage layer; must not cover Flashcards / Quiz buttons on phones |
| `PanelParts` (`Note`, `Grid`, `Calc`, `NumInput`, `Toggle`, `f4`) | Keep | |
| `exampleTab` | Keep | starter |
| `statTables` (z / t / χ²) | Drop from shared | stats-only; goes with a stats subject. Network `netTables` and Dis-Sys `dsTabs` move with their subjects later |

## 8. Quiz (`components/quiz/`)

| Item | Verdict | Notes |
|---|---|---|
| Question shape `{ n, parts[], img[], choices[], answer[] }` with HTML strings | Adapt | add stable `id`, required `explain`, optional `tags` (TOEIC part, skill), `passage` for TOEIC Part 6/7 (no `audio` in v1: Listening = YouTube links); consider Markdown instead of raw HTML; validated by schema |
| `explain` field + "เฉลยละเอียด" box (Dis-Sys) | Keep | required for generated questions |
| `QuizOverview` (total score, per-set bars, filter all / todo / wrong, clear all) | Keep | |
| `QuizSet` + `standalone` (Dis-Sys: in-chapter set ignores the page filter) | Keep | |
| Reveal set / reveal all without scoring (Dis-Sys) | Keep | |
| Per-question "ดูเฉลย" (-1 = revealed) and "ลองใหม่" | Keep | |
| Multiple correct answers | Keep | |
| Image zoom on tap | Keep | |
| Letters A–D uppercase (Dis-Sys) | Keep | matches TOEIC answer sheets too |
| Module-level store with `useSyncExternalStore` writing `localStorage` directly | Adapt | same pattern, but backed by the storage layer; answers keyed by question `id` not `setId:n` |
| One global `questions.json` imported at module load | Drop | per-subject sets, lazy loaded |
| Answer history (only the last pick is stored today) | Adapt | keep attempts with timestamps so the dashboard and "wrong → flashcard" can work later |

## 9. Lib (`src/lib/`)

| File | Verdict | Notes |
|---|---|---|
| `plot.ts` (`drawFrame`, `drawMarker`, `cssVar`, `withAlpha`, `niceTicks`) | Keep | |
| `hooks.ts` → `useCanvas`, `useHeadings`, `useActiveHeading`, `useScrollProgress`, `useAutoHideScrollbar` | Keep | |
| `hooks.ts` → `useHashRoute`, `navigate` | Drop | replaced by the router |
| `math.ts` (`fmt`, `range`, `erf`, normal/t/χ² functions, `invertCdf`) | Adapt | keep `fmt`/`range` shared; the stats functions go with a stats subject |
| `random.ts` (`mulberry32`, `newSeed`) | Keep | also useful for deterministic shuffles |
| `readingPosition.ts` | Adapt | see `ReadingPosition` |
| `net.ts` (Network) | Later | moves with the Network subject |

## 10. Styles (`src/styles/`)

| File | Verdict | Notes |
|---|---|---|
| `themes.ts` (9 accent presets × 3 bases × auto/light/dark, `overrides`, hex-only, generated favicon, `applyChapterAccent`) | Adapt | keep the generator; add per-subject accent; Dis-Sys fix (`<Def>` follows chapter accent) included; favicon becomes the hub's |
| `theme.css` (font + layout tokens) | Keep | add tokens for the two-level sidebar |
| `global.css` (base, auto-hide scrollbar, search highlight colours) | Keep | |
| `prose.css` | Adapt | take the Dis-Sys version: highlighter-band bold/`mark`, scrolling `.katex-display` and `pre` on phones, no section numbers on `extra` pages |
| `fonts.css` | Keep | |
| Network dark-only `#050505`, Dis-Sys dark-only `#000000`, Dis-Sys blue `--tip` | Adapt | hub default is light (white); dark = black stays; a migrated subject may keep its own look via its subject style |

## 11. Docs and workflow files

| File | Verdict | Notes |
|---|---|---|
| `CLAUDE.md` (Thai, TODO-driven per course) | Adapt | one hub `CLAUDE.md` (English); per-subject facts (sources, exam scope/rules, past-exam focus) move into each subject's own notes file |
| `HANDOFF.md` (chapter status table, setup checklist, log) | Adapt | hub status + a per-subject status table |
| `FEATURES.md` | Adapt | becomes a module/feature list once built |
| `docs/components.md` | Keep (rewrite) | component reference for the shared library |
| `README.md` "start a new subject" steps | Adapt | becomes "add a subject": folder + config + content |
| Workflow rules: Thai chat, commit locally before push, only commit own files, Co-Authored-By, check 1280 px + 390 px, `.katex-error` = 0 | Keep | carried into `CLAUDE.md` |
| VM steps (`--no-bin-links --os=win32`, `--outDir /tmp/out`, git bundle push) | Drop | not needed in Claude Code on Windows |

## 12. Decisions found in the repos (carry over)

- No icon next to the site name; favicon only.
- Dark mode = black background.
- Per-chapter accent colours; Network: yellow #f3d98a / lime #d7e48f / green #a9d99c; Dis-Sys palette (Navy Electric, Electric Violet, Dark Raspberry, Hot Fuchsia, Blaze Orange, Amber Gold, lifted for black) with purple `#a66bff` as the app colour.
- `<Tip>` blue (Dis-Sys).
- Chapter numbers may follow lecture numbers; homework page `A`; extra pages `C` (Cheat Sheet) and `Q` (all questions).
- Each chapter ends with a summary table, a "next chapter" `<Tip>`, and ≤10 exam-style MCQs with detailed explanations.
- Shorter text, more pictures and widgets (Network feedback).
- Parked: right-click highlights (needs a backend) → Later: highlights/notes.

## 13. Port log

Every template file brought into Study Hub, where it went and what changed. Source = `exam-summary-template` at `e644f7d` unless a row says Dis-Sys (`dis-sys-summary` at `06764b5`). Goal: keep component APIs so old course MDX migrates with few edits.

| Milestone | Template file | Study Hub file | Changes |
|---|---|---|---|
| M0 | `vite.config.ts` (`katexWoff2Only`, MDX + remark/rehype plugins) | `vite.config.ts` | same plugin and MDX pipeline; added `remark-frontmatter` + `remark-mdx-frontmatter` (chapter frontmatter export `frontmatter`), `@` alias; dropped `vite-plugin-singlefile`, `base: './'`, `assetsInlineLimit` |
| M0 | `src/styles/themes.ts` | `src/styles/themes.ts` | kept `ACCENTS`, `BASES`, `overrides`, `mixHex`, `themeCss`, `applyTheme` (favicon), `applyChapterAccent`. Added: `sheet` base (Highlighted Sheet) as default, `ink` accent as default, hub tokens (`--desk --sheet --sheet-2 --line --line-strong --btn --ok --bad --slip`, `--shadow`, `--band-alpha`), both schemes emitted and picked by `<html data-theme>` (`applyThemeMode`: light default / dark / auto), `subjectCss` for per-subject `--hl --name --ink`. Template names `--bg --surface --surface-2 --border` still emitted with the same values. Callout colours from the approved mockup (Tip blue, the Dis-Sys habit). `applyChapterAccent` includes the Dis-Sys fix (`<Def>` follows the chapter accent) and also sets `--ink`. Dark bases use a black desk. Favicon redrawn as the hub's (sheet + highlighter tab) |
| M0 | `src/styles/fonts.css` | `src/styles/fonts.css` | unchanged (Google Sans Latin/Greek/Thai 400–700) |
| M0 | `src/styles/theme.css` | `src/styles/theme.css` | kept `--font-sans`, `--font-mono`, `--radius`, `--radius-lg`, `--sidebar-w`, `--content-w` (now 264 / 760 per DESIGN §7.2); added type scale, spacing, `--radius-s/-m`, `--toc-w`, `--topbar-h`, `--tap`, default `--hl --name --ink` |
| M0 | `src/styles/global.css` | `src/styles/global.css` | kept box-sizing, `code`, KaTeX overflow rules, `.small`, auto-hide scrollbars, `::highlight(page-search…)`; body now on `--desk` at 16 px / 1.55 (prose keeps 17 px in `prose.css`), focus ring, selection in the highlighter colour, `.muted`, `.num`, `.visually-hidden` |
| M0 | `src/vite-env.d.ts` | `src/vite-env.d.ts` | `*.mdx` module also exports `frontmatter`; `VITE_APP_ENV` typed |
| M1 | `src/lib/plot.ts`, `src/lib/random.ts` | same paths | unchanged (header comment only) |
| M1 | `src/lib/math.ts` | `src/lib/math.ts` | only `range` and `fmt` kept (the stats functions were Stat-specific) |
| M1 | `src/lib/hooks.ts` | `src/lib/hooks.ts` | `useHashRoute` / `navigate` dropped (React Router); `useCanvas` redraws on the hub's `themechange` event instead of `matchMedia`; `useHeadings`, `useActiveHeading`, `useScrollProgress`, `useAutoHideScrollbar` unchanged |
| M1 | `components/content/Callout.tsx` (+ CSS) | `src/components/content/Callout.tsx` | same API (`type`, `title`, `Def/Example/Warn/Tip`, `CALLOUT_LABEL`, `CalloutLegend`); labels English (Definition / Example / Watch out / Exam tip); thin tinted border |
| M1 | `components/content/Solution.tsx` | `src/components/content/Solution.tsx` | same API; default label "Show solution" |
| M1 | `components/content/Compare.tsx` | `src/components/content/Compare.tsx` | unchanged API; cards are sheets with a hairline |
| M1 | `components/content/Figure.tsx` | `src/components/content/Figure.tsx` | same props (+ optional `alt`); looks in the current subject's `assets/` (any sub-folder, jpg/png/webp/svg, extension optional); Dis-Sys width fix `min(width, 100%)`; missing file shows a note |
| M1 | `components/content/mdxComponents.ts` | `src/components/content/mdxComponents.ts` | shared set only; Stat widgets (`NormalArea`, `CLTSimulator`) no longer shared; subject widgets merge in from `widgets/index.ts`; `QuizSet` added by M4 |
| M1 | `components/interactive/Widget.tsx`, `Slider.tsx`, `ExampleWidget.tsx` (+ CSS) | `src/components/interactive/` | same APIs (`Widget`, `Controls`, `ButtonRow`, `Readout`, `PlotCanvas`, `Slider`); text in English ("Try it") |
| M1 | `components/panel/FloatingPanel.tsx`, `PanelParts.tsx`, `exampleTab.tsx` (+ CSS) | `src/components/panel/` | same API (`title`, `buttonLabel`, `tabs`); last tab stored through the storage layer (`<subject>/panel`, not localStorage); button sits above the phone bottom bar (`--bottom-offset`); English labels |
| M1 | `components/layout/ComingSoon.tsx` | `src/components/layout/ComingSoon.tsx` | generic: title + what the page will hold + optional back link; `SoonBadge` for list rows |
| M1 | `components/layout/AppShell.tsx` (+ CSS) | `src/components/layout/AppShell.tsx` + `SubjectSidebar.tsx` + `SubjectMenu.tsx` | rewritten around the same ideas (sticky sidebar / drawer, `[` collapse, auto-hide scrollbars): two-level navigation, tablet section tabs, phone bottom tabs + More sheet, collapse stored in `app/ui`, focus routes hide chrome, shortcuts `g h`, `g s`, `?` |
| M1 | `src/styles/prose.css` (Dis-Sys) | `src/styles/prose.css` | highlighter band on `strong` / `mark` (on when `data-prose="highlighter"`), no band in `th`, scrolling display math / code / tables, `[data-group=extra]` without numbers; section numbers in the subject ink; words wrap whole inside table cells |
| M3 | `chapters/registry.ts` | `src/modules/summary/chapters.ts` | per subject, from the content index; `chapterLabel` with the Dis-Sys fix; MDX lazy per chapter via `import.meta.glob`; `neighbours`, `sourceLine` added |
| M3 | `components/layout/ChapterMenu.tsx` | `src/modules/summary/ChapterMenu.tsx` + `ChapterList.tsx` | the menu is a column next to the main sidebar (drawer below 1100) with read ticks and the open chapter's sections; the list page adds blurbs, a read meter and "Continue reading" |
| M3 | `components/layout/ChapterHeader.tsx` | inside `src/modules/summary/ChapterPage.tsx` | same big number + kicker + title + legend; the source line reads structured `sources`; no glow (mockup look); Draft / Sample badges |
| M3 | `components/layout/TableOfContents.tsx` | `src/components/layout/TableOfContents.tsx` | English label, hairline rail with the active row in the subject ink, unnumbered on extra pages, `box` variant; shown inside the chapter menu under the open chapter |
| M3 | `components/layout/ReadingProgress.tsx` | `src/modules/summary/ReadingProgress.tsx` | subject ink colour, above the top bar |
| M3 | `components/layout/ReadingPosition.tsx` + `lib/readingPosition.ts` | `src/modules/summary/ReadingPosition.tsx` + `position.ts` | same block + offset algorithm; saved in `<subject>/summary` (`pos:<id>`, `last`) through the store, throttled; a missing block → top, no toast; English toast above the bottom bar |
| M3 | `components/layout/PageSearch.tsx` | `src/components/layout/PageSearch.tsx` | same Highlight API search (incl. closed `<details>`); English; "Find /" pill, in the top bar below 1100 px; the term is kept across chapters |
| M4 | `components/quiz/Quiz.tsx` (Dis-Sys) → `QuestionCard` | `src/modules/quiz/QuestionCard.tsx` | presentational only; English labels ("Show answer", "Try again", "Explanation"); HTML from the build-time render; images `after: prompt | choices` from the subject's assets, tap to zoom; "outdated" note |
| M4 | `components/quiz/Quiz.tsx` (Dis-Sys) → `QuizSet standalone` | `src/modules/quiz/QuizSetEmbed.tsx` (+ `SetBody.tsx`) | `<QuizSet id>` lazy in chapters, shares answers with the Quiz section, "Open in Quiz" link; passages grouped with their questions |
| M4 | `components/quiz/Quiz.tsx` (Dis-Sys) → `QuizOverview` + module store | `src/modules/quiz/QuizOverview.tsx`, `SetPage.tsx`, `RetryPage.tsx`, `data.ts` | overview = total, per-set bars, topic table, retry; filter on the set page; `useSyncExternalStore` store replaced by the storage layer, keyed by stable ids, full attempt history |
