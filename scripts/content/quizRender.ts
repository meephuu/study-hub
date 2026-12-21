/**
 * Build-time rendering of quiz sets (DESIGN §1 "Markdown in JSON: compiled at build by a Vite plugin").
 * Prose fields are Markdown (GFM + $math$); the app receives HTML, so no Markdown/KaTeX code ships to the
 * browser. Each question also gets `h`, a short hash of what decides right or wrong (choices + answer):
 * an attempt saved with another hash is "outdated" (DESIGN §5.2 edge case).
 */
import { unified } from 'unified'
import remarkParse from 'remark-parse'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import remarkRehype from 'remark-rehype'
import rehypeKatex from 'rehype-katex'
import rehypeStringify from 'rehype-stringify'
import type { QuizSet } from '../../src/lib/content/schemas'
import { questionHash } from './hash'

const md = unified().use(remarkParse).use(remarkGfm).use(remarkMath).use(remarkRehype).use(rehypeKatex).use(rehypeStringify)

export function renderBlock(text: string): string {
  return String(md.processSync(text)).trim()
}

/** Inline Markdown (choices): one paragraph without its <p>. */
export function renderInline(text: string): string {
  const html = renderBlock(text)
  const m = /^<p>([\s\S]*)<\/p>$/.exec(html)
  return m && !m[1].includes('<p>') ? m[1] : html
}

export { fnv1a, questionHash } from './hash'

export interface RenderedQuestion extends Omit<QuizSet['questions'][number], 'prompt' | 'choices' | 'explanation'> {
  /** HTML */
  prompt: string
  /** HTML (inline) */
  choices: string[]
  /** HTML */
  explanation: string
  /** content hash, see questionHash */
  h: string
}
export interface RenderedSet extends Omit<QuizSet, 'questions' | 'passages'> {
  passages?: { id: string; title?: string; text: string; images?: NonNullable<QuizSet['passages']>[number]['images'] }[]
  questions: RenderedQuestion[]
}

export function renderSet(set: QuizSet): RenderedSet {
  return {
    ...set,
    passages: set.passages?.map((p) => ({ ...p, text: renderBlock(p.text) })),
    questions: set.questions.map((q) => ({
      ...q,
      prompt: renderBlock(q.prompt),
      choices: q.choices.map(renderInline),
      explanation: renderBlock(q.explanation),
      h: questionHash(q),
    })),
  }
}
