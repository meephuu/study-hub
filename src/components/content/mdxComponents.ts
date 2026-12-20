import type { MDXComponents } from 'mdx/types'
import { ExampleWidget } from '../interactive/ExampleWidget'
import { Callout, Def, Example, Tip, Warn } from './Callout'
import { Compare, CompareItem } from './Compare'
import { Figure } from './Figure'
import { Solution } from './Solution'

/**
 * Components every chapter's MDX can use without importing them (shared library).
 * Ported from exam-summary-template src/components/content/mdxComponents.ts. Changed: the stats widgets
 * (NormalArea, CLTSimulator) are no longer shared; subject-only widgets come from the subject's
 * `widgets/index.ts` and are merged per subject by the Summary module. QuizSet / QuizOverview are added
 * by the Quiz module (M4). `npm run validate` fails on an MDX tag that is registered nowhere.
 */
export const mdxComponents: MDXComponents = {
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
}

/** Names validate accepts in MDX (shared components; modules add theirs). */
export const SHARED_MDX_NAMES = Object.keys(mdxComponents)
