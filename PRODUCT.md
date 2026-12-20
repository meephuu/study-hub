# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

React 19 + Vite + TypeScript + MDX + KaTeX, deployed on Vercel as a SPA with real URLs (Phu's brief: keep the template's stack unless there is a strong reason; Next.js was allowed and compared in `docs/DESIGN.md`). No build step for design mockups (static HTML in `docs/mockup/`).

## Users

One user: Meephu (Phu), a Computer Engineering student at Chulalongkorn University, reading Thai and English. Studies university courses for midterms/finals and self-learning goals (first: TOEIC Listening & Reading, target 600+).

Usage scene (confirmed): **phone for quick sessions** several times a day (flashcard reviews, checking today's plan), **laptop for deep sessions** (reading summary chapters, doing quiz sets, planning).

## Product Purpose

One web app for studying everything Phu cares about. It replaces separate per-course summary sites with one hub where every study tool (Summary, Quiz, Flashcards with spaced repetition, Roadmap, Study Plan) is a shared module and a subject is just data. Success: Phu reaches the TOEIC target and keeps using the hub for later courses; adding a subject needs no new UI code.

## Positioning

Content is written for exactly one learner by Claude Code from real course documents or cited research, checked by schemas, and every tool (summary, cards, quiz, plan) is wired to the same subject and progress. Generic study apps can't hold a course's own slides-derived chapters, widgets and past-exam style next to a researched skill plan.

## Operating Context

- Home answers first: **every subject at a glance** – its exam/target date countdown, progress, and what is due today (cards, plan items) (confirmed priority).
- Inside a subject: a section menu (Overview, Summary, Roadmap, Study Plan, Flashcards, Quiz).
- Content authored in the repo as MDX/JSON by Claude; no in-browser editing.
- Progress stored in the browser (localStorage) behind a storage layer; export/import file until cloud sync.
- Online only; no offline mode.

## Capabilities and Constraints

- UI text in English; content per subject in Thai or English. Fonts must render Thai and Latin (and Greek for math).
- Light theme by default, dark mode available with a black background.
- Each subject has its own accent and may carry its own content style; chapters may override the accent.
- Must work at 390 px on a phone with no horizontal scroll.
- Later, not v1: timed mock exam, progress dashboard, cloud sync + login, migrating the Network and Dis-Sys sites, highlights/notes.

## Brand Commitments

- Name: **Study Hub**. No icon next to the name in the sidebar; the icon is only the favicon.
- Dark mode background is black.
- **Google Sans** is Phu's font (confirmed 2026-12-20): UI and body text, Thai and Latin, self-hosted.
- Hub look (chosen 2026-12-20 on the impeccable decision page): **Highlighted Sheet**, with Phu's steer: highlighting used sparingly, and **each subject shown as its own card**.
- Carries over the reading tools of Phu's `exam-summary-template` (callout boxes Def/Example/Warn/Tip, numbered sections, TOC, find-in-page, reading position, widgets).

## Evidence on Hand

- Prior sites: `meephuu/exam-summary-template`, `meephuu/network-summary`, `meephuu/dis-sys-summary` (see `docs/TEMPLATE-NOTES.md`).
- No TOEIC content exists yet; mockups use clearly synthetic sample content. No real progress data, scores or score conversions may be invented as facts.

## Product Principles

1. **No gamification.** No streaks, badges, points or confetti; progress is shown as plain facts (confirmed by Phu).
2. **Every screen answers "what next".** Due cards and today's plan are one tap from anywhere.
3. **Trustworthy content first.** Sources are visible; nothing invented.
4. **Subjects are data, modules are shared.** A subject never needs its own UI except optional widgets.
5. **Quick on the phone, deep on the laptop.**
