/**
 * The content index written by `npm run validate` (src/generated/content-index.json): every subject's
 * chapter / set / deck metadata without the content itself, so lists and menus never load a chapter's MDX.
 */
import type { ChapterIndex, ContentIndex, SubjectIndex } from '../../../scripts/content/check'
import raw from '@/generated/content-index.json'

export type { ChapterIndex, SubjectIndex }

const INDEX = raw as unknown as ContentIndex

const EMPTY: SubjectIndex = { chapters: [], quiz: [], decks: [], roadmap: null, links: [], linkSections: [], linkTags: [] }

export const indexOf = (subjectId: string): SubjectIndex => INDEX.subjects[subjectId] ?? EMPTY
