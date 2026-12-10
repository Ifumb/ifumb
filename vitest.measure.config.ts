import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

/** Timings run by hand (`pnpm measure:layout`), never in CI: a timed assertion would be flaky. */
export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/measure/**/*.measure.ts'],
    testTimeout: 120_000,
  },
  resolve: {
    alias: {
      '@tests': fileURLToPath(new URL('./tests', import.meta.url)),
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      // reason: see vitest.config.ts — `server-only` throws outside the react-server condition.
      'server-only': fileURLToPath(new URL('./node_modules/server-only/empty.js', import.meta.url)),
    },
  },
})
