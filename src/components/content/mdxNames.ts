/**
 * Names of the shared MDX components, as plain data so `npm run validate` (Node, no React or CSS) can
 * check every capitalised tag in chapter MDX. `mdxComponents.ts` is typed against this list, so the two
 * can't drift apart. Modules add their own names here when they register MDX components (QuizSet in M4).
 */
export const SHARED_MDX_NAMES = [
  'Callout',
  'Def',
  'Example',
  'Warn',
  'Tip',
  'Solution',
  'Compare',
  'CompareItem',
  'Figure',
  'ExampleWidget',
  // Quiz module: a question set at the end of a chapter
  'QuizSet',
] as const

export type SharedMdxName = (typeof SHARED_MDX_NAMES)[number]
