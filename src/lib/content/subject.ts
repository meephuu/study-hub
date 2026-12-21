/**
 * `defineSubject` – the typed helper every `src/subjects/<id>/subject.config.ts` default-exports.
 * The data part is checked by `SubjectConfigSchema` at build time (`npm run validate`) and at startup.
 */
import type { ComponentType } from 'react'
import type { MDXComponents } from 'mdx/types'
import type { PanelTab } from '@/components/panel/FloatingPanel'
import type { SubjectConfigData } from './schemas'

/** What a subject's optional `widgets/index.ts` exports (DESIGN §3.4). */
export interface SubjectWidgets {
  mdxComponents?: MDXComponents | Record<string, ComponentType<never>>
  panelTabs?: PanelTab[]
  panel?: { title: string; buttonLabel: string }
  /** optional: widgets to show on /collection, each by its key in mdxComponents, with what it does and how to write it */
  collection?: { name: string; title: string; note?: string; code?: string }[]
}

export type SubjectConfig = SubjectConfigData & {
  /** optional, lazy: this subject's own widgets and floating-panel tabs */
  widgets?: () => Promise<SubjectWidgets>
}

export function defineSubject(config: SubjectConfig): SubjectConfig {
  return config
}
