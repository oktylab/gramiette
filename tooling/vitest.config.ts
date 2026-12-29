import { defineConfig } from 'vitest/config'
import { fileURLToPath } from 'node:url'
import OWN_WORKER from './ownWorker.json' with { type: 'json' }

// ahead of UTC and with a summer time, so that a day of UTC never passes for a day of the person
process.env.TZ = 'Europe/Paris'

export default defineConfig({
  resolve: { alias: { '@': fileURLToPath(new URL('../src', import.meta.url)) } },
  root: fileURLToPath(new URL('..', import.meta.url)),
  test: {
    globalSetup: ['tests/plugins/conventions/setup.ts', 'tests/plugins/makeTemplates.ts'],
    setupFiles: ['tests/setup.ts'],
    environment: 'node',
    // threads of one process share the code of Postgres; each has a database of its own
    pool: 'threads',
    maxWorkers: 4,
    // what a file is turned into is kept until its text changes
    fsModuleCache: true,
    fsModuleCachePath: '.build/tests/modules',
    testTimeout: 30_000,
    hookTimeout: 30_000,
    restoreMocks: true,
    // a test that needs the one before it fails some day; the run prints the seed that shows it again
    sequence: { shuffle: { tests: true } },
    projects: [
      {
        extends: true,
        // a worker loads the app and opens its database once, for all the files it runs
        test: {
          name: 'app',
          include: ['tests/**/*.test.ts'],
          exclude: Object.keys(OWN_WORKER),
          isolate: false,
          unstubGlobals: true,
        },
      },
      // each of these loads the app for itself, a second or more; the list is closed, with a reason for each. Vitest goes
      // by the name: these are the longest files and have to start first
      { extends: true, test: { name: 'alone', include: Object.keys(OWN_WORKER) } },
    ],
  },
})
