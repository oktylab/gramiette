import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'
import OWN_WORKER from './ownWorker.json'

process.env.TZ = 'Europe/Paris'

export default defineConfig({
  resolve: { alias: { '@': fileURLToPath(new URL('../src', import.meta.url)) } },
  root: fileURLToPath(new URL('..', import.meta.url)),
  test: {
    globalSetup: ['tests/plugins/conventions/setup.ts', 'tests/plugins/makeTemplates.ts'],
    setupFiles: ['tests/setup.ts'],
    environment: 'node',
    pool: 'threads',
    maxWorkers: 4,
    fsModuleCache: true,
    fsModuleCachePath: '.build/tests/modules',
    testTimeout: 30_000,
    hookTimeout: 30_000,
    restoreMocks: true,
    sequence: { shuffle: { tests: true } },
    projects: [
      {
        extends: true,
        test: {
          name: 'app',
          include: ['tests/**/*.test.ts'],
          exclude: Object.keys(OWN_WORKER),
          isolate: false,
          unstubGlobals: true,
        },
      },
      { extends: true, test: { name: 'alone', include: Object.keys(OWN_WORKER) } },
    ],
  },
})
