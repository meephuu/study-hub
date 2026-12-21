import { lazy, type ComponentType } from 'react'
import { ExampleWidget } from '../interactive/ExampleWidget'
import { Callout, Def, Example, Tip, Warn } from './Callout'
import { Compare, CompareItem } from './Compare'
import { Figure } from './Figure'
import { Solution } from './Solution'
import type { SharedMdxName } from './mdxNames'

// lazy, so the quiz code loads only for chapters that end with a set
const QuizSet = lazy(() => import('@/modules/quiz/QuizSetEmbed'))

/**
 * Components every chapter's MDX can use without importing them (shared library).
 * Ported from exam-summary-template src/components/content/mdxComponents.ts. Changed: the stats widgets
 * (NormalArea, CLTSimulator) are no longer shared; subject-only widgets come from the subject's
 * `widgets/index.ts` and are merged per subject by the Summary module. QuizSet / QuizOverview are added
 * by the Quiz module (M4). `npm run validate` fails on an MDX tag that is registered nowhere.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- MDX passes arbitrary props
export const mdxComponents: Record<SharedMdxName, ComponentType<any>> = {
  // content boxes
  Callout,
  Def,
  Example,
  Warn,
  Tip,
  Solution,
  Compare,
  CompareItem,
  Figure,
  // widgets
  ExampleWidget,
  // Quiz module: <QuizSet id="set-id" /> (shares answers with the Quiz section)
  QuizSet,
}
