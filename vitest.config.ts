import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

/** Unit tests for pure logic (scheduler, plan generator, store, migrations, theme helpers). */
export default defineConfig({
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  test: {
    include: ['src/**/*.test.ts', 'scripts/**/*.test.ts', 'api/**/*.test.ts'],
    environment: 'node',
  },
})
