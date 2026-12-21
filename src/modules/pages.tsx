/**
 * Module pages, lazy so each module is its own chunk. A module page renders everything under
 * `/:subject/<path>/*` (it may use descendant <Routes> for its own sub-pages). Modules without a page yet
 * show "Coming soon".
 */
import { lazy, type ComponentType, type LazyExoticComponent } from 'react'
import type { ModuleIdT } from '@/lib/content/schemas'

export const MODULE_PAGES: Partial<Record<ModuleIdT, LazyExoticComponent<ComponentType>>> = {
  overview: lazy(() => import('./overview/OverviewPage')),
  summary: lazy(() => import('./summary/SummaryPage')),
  quiz: lazy(() => import('./quiz/QuizPage')),
  flashcards: lazy(() => import('./flashcards/FlashcardsPage')),
  roadmap: lazy(() => import('./roadmap/RoadmapPage')),
  plan: lazy(() => import('./plan/PlanPage')),
  links: lazy(() => import('./links/LinksPage')),
}

/** What each module will hold, for its "Coming soon" page. */
export const MODULE_BLURBS: Record<ModuleIdT, string> = {
  overview: 'Goal, countdown, test format and progress.',
  summary: 'Chapters to read, with a table of contents, find-in-page and your reading position.',
  quiz: 'Question sets with instant feedback, explanations and per-topic accuracy.',
  flashcards: 'Vocabulary decks reviewed with spaced repetition (FSRS).',
  roadmap: 'The stages from where you are now to the target.',
  plan: 'Dated tasks, day by day, sized to your study time.',
  links: 'Checked external resources, such as listening practice videos.',
}
