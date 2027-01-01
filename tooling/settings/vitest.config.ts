import { defineConfig } from 'vitest/config'
import { ROOT } from '../system/config/paths'
import { OWN_WORKER } from './ownWorker'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export default defineConfig(() => {
  process.env.TZ = 'Europe/Paris'
  return {
    resolve: {
      alias: {
        '@/data': `${ROOT}/data`,
        '@': `${ROOT}/src`,
        'next/dynamic': `${ROOT}/node_modules/next/dist/shared/lib/app-dynamic.js`,
      },
    },
    root: ROOT,
    test: {
      globalSetup: [
        'tests/plugins/runLimits.ts',
        'tests/plugins/writeSources.ts',
        'tests/plugins/conventions/setup.ts',
        'tests/plugins/makeTemplates.ts',
      ],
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
  }
})
