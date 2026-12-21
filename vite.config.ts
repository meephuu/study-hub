import { fileURLToPath } from 'node:url'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import mdx from '@mdx-js/rollup'
import remarkFrontmatter from 'remark-frontmatter'
import remarkMdxFrontmatter from 'remark-mdx-frontmatter'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'
import rehypeSlug from 'rehype-slug'
import { devCloudSave } from './scripts/vite/devCloudSave'
import { quizSets } from './scripts/vite/quizSets'
import { remarkMarkParagraph } from './scripts/vite/remarkMarkParagraph'

/** KaTeX ships woff2 + woff + ttf for every font. Modern browsers only need woff2,
 *  so drop the others to keep the build small. (Ported from exam-summary-template.) */
function katexWoff2Only(): Plugin {
  return {
    name: 'katex-woff2-only',
    enforce: 'pre',
    transform(code, id) {
      if (!/katex(\.min)?\.css/.test(id)) return
      return code.replace(/,\s*url\([^)]*\.(woff|ttf)\)\s*format\("(woff|truetype)"\)/g, '')
    },
  }
}

// VITE_APP_ENV: 'preview' on Vercel preview deploys (separate storage prefix, DESIGN §8). Taken from Vercel's own
// VERCEL_ENV so no setting is needed in the dashboard; an explicit VITE_APP_ENV wins. Set on process.env before
// Vite loads env, so it reaches both import.meta.env and %VITE_APP_ENV% in index.html.
process.env.VITE_APP_ENV ||= process.env.VERCEL_ENV || 'development'

export default defineConfig({
  build: {
    rollupOptions: {
      // `name.hash.ext` (not Vite's default `name-hash.ext`): changed 2026-12-21 so every file got a new URL
      // after a deploy race left browsers holding index.html under a stylesheet's URL (DESIGN §8)
      output: {
        entryFileNames: 'assets/[name].[hash].js',
        chunkFileNames: 'assets/[name].[hash].js',
        assetFileNames: 'assets/[name].[hash][extname]',
      },
    },
  },
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  plugins: [
    {
      enforce: 'pre',
      ...mdx({
        remarkPlugins: [remarkFrontmatter, [remarkMdxFrontmatter, { name: 'frontmatter' }], remarkGfm, remarkMath, remarkMarkParagraph],
        rehypePlugins: [rehypeSlug, rehypeKatex],
      }),
    },
    react({ include: /\.(mdx|tsx|ts)$/ }),
    katexWoff2Only(),
    quizSets(),
    devCloudSave(),
  ],
  server: { port: 5173 },
})
