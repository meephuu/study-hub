/// <reference types="vite/client" />

declare module '*.mdx' {
  import type { MDXProps } from 'mdx/types'
  /** YAML frontmatter, exported by remark-mdx-frontmatter */
  export const frontmatter: Record<string, unknown>
  export default function MDXContent(props: MDXProps): JSX.Element
}

interface ImportMetaEnv {
  /** 'production' | 'preview' | 'development' (Vercel); preview deploys use their own storage prefix */
  readonly VITE_APP_ENV?: string
}

/** Quiz sets rendered at build time (scripts/vite/quizSets.ts): '<subject>/<set>' → lazy loader. */
declare module 'virtual:quiz-sets' {
  import type { RenderedSet } from '../scripts/content/quizRender'
  const sets: Record<string, () => Promise<RenderedSet>>
  export default sets
}
