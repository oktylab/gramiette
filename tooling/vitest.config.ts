import { defineConfig } from 'vitest/config'
import { fileURLToPath } from 'node:url'

export default defineConfig({
  resolve: { alias: { '@': fileURLToPath(new URL('../src', import.meta.url)) } },
  root: fileURLToPath(new URL('..', import.meta.url)),
  test: {
    include: ['tests/**/*.test.ts'],
    // the code's own rules, before any test
    globalSetup: ['tests/conventions/run.ts'],
    setupFiles: ['tests/setup.ts'],
    environment: 'node',
    // every test file of a service starts its own Postgres (about 400 MB): with one per core the machine runs out of memory
    maxWorkers: 2,
    // tests of the services each start a Postgres in memory; give them room
    testTimeout: 30_000,
    hookTimeout: 60_000,
  },
})
